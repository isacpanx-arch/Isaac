import { Router } from "express";
import { db } from "@workspace/db";
import { projectsTable, membersTable, tasksTable } from "@workspace/db";
import { eq, sql, and, isNull } from "drizzle-orm";
import {
  CreateProjectBody,
  UpdateProjectBody,
  UpdateProjectParams,
  DeleteProjectParams,
  GetProjectParams,
  GetProjectProgressParams,
  ListProjectsQueryParams,
} from "@workspace/api-zod";

const router = Router();

function formatProject(
  p: typeof projectsTable.$inferSelect,
  ownerName: string | null,
  taskCount: number,
  completedTaskCount: number,
) {
  return {
    id: p.id,
    name: p.name,
    description: p.description ?? null,
    status: p.status,
    deadline: p.deadline ?? null,
    ownerId: p.ownerId ?? null,
    ownerName,
    taskCount,
    completedTaskCount,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

router.get("/projects", async (req, res) => {
  const parsed = ListProjectsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }
  try {
    const conditions = parsed.data.status
      ? [eq(projectsTable.status, parsed.data.status)]
      : [];

    const projects = await db
      .select()
      .from(projectsTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(projectsTable.createdAt);

    const result = await Promise.all(
      projects.map(async (p) => {
        const owner = p.ownerId
          ? await db.select({ name: membersTable.name }).from(membersTable).where(eq(membersTable.id, p.ownerId)).then((r) => r[0])
          : null;
        const [counts] = await db
          .select({
            total: sql<number>`count(*)::int`,
            done: sql<number>`sum(case when ${tasksTable.status} = 'done' then 1 else 0 end)::int`,
          })
          .from(tasksTable)
          .where(eq(tasksTable.projectId, p.id));
        return formatProject(p, owner?.name ?? null, counts?.total ?? 0, counts?.done ?? 0);
      }),
    );
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to list projects");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/projects", async (req, res) => {
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }
  try {
    const [project] = await db
      .insert(projectsTable)
      .values({
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        status: parsed.data.status ?? "active",
        deadline: parsed.data.deadline ?? null,
        ownerId: parsed.data.ownerId ?? null,
      })
      .returning();
    res.status(201).json(formatProject(project, null, 0, 0));
  } catch (err) {
    req.log.error({ err }, "Failed to create project");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/projects/:id", async (req, res) => {
  const parsed = GetProjectParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, parsed.data.id));
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    const owner = project.ownerId
      ? await db.select({ name: membersTable.name }).from(membersTable).where(eq(membersTable.id, project.ownerId)).then((r) => r[0])
      : null;
    const [counts] = await db
      .select({
        total: sql<number>`count(*)::int`,
        done: sql<number>`sum(case when ${tasksTable.status} = 'done' then 1 else 0 end)::int`,
      })
      .from(tasksTable)
      .where(eq(tasksTable.projectId, project.id));
    res.json(formatProject(project, owner?.name ?? null, counts?.total ?? 0, counts?.done ?? 0));
  } catch (err) {
    req.log.error({ err }, "Failed to get project");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/projects/:id", async (req, res) => {
  const paramsParsed = UpdateProjectParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateProjectBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.issues });
    return;
  }
  try {
    const updateData: Partial<typeof projectsTable.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (bodyParsed.data.name !== undefined) updateData.name = bodyParsed.data.name;
    if (bodyParsed.data.description !== undefined) updateData.description = bodyParsed.data.description ?? null;
    if (bodyParsed.data.status !== undefined) updateData.status = bodyParsed.data.status;
    if (bodyParsed.data.deadline !== undefined) updateData.deadline = bodyParsed.data.deadline ?? null;
    if (bodyParsed.data.ownerId !== undefined) updateData.ownerId = bodyParsed.data.ownerId ?? null;

    const [updated] = await db
      .update(projectsTable)
      .set(updateData)
      .where(eq(projectsTable.id, paramsParsed.data.id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    const owner = updated.ownerId
      ? await db.select({ name: membersTable.name }).from(membersTable).where(eq(membersTable.id, updated.ownerId)).then((r) => r[0])
      : null;
    const [counts] = await db
      .select({
        total: sql<number>`count(*)::int`,
        done: sql<number>`sum(case when ${tasksTable.status} = 'done' then 1 else 0 end)::int`,
      })
      .from(tasksTable)
      .where(eq(tasksTable.projectId, updated.id));
    res.json(formatProject(updated, owner?.name ?? null, counts?.total ?? 0, counts?.done ?? 0));
  } catch (err) {
    req.log.error({ err }, "Failed to update project");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/projects/:id", async (req, res) => {
  const parsed = DeleteProjectParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    await db.delete(projectsTable).where(eq(projectsTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete project");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/projects/:id/progress", async (req, res) => {
  const parsed = GetProjectProgressParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const [project] = await db.select({ name: projectsTable.name }).from(projectsTable).where(eq(projectsTable.id, parsed.data.id));
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    const tasks = await db.select({ status: tasksTable.status }).from(tasksTable).where(eq(tasksTable.projectId, parsed.data.id));
    const total = tasks.length;
    const todo = tasks.filter((t) => t.status === "todo").length;
    const inProgress = tasks.filter((t) => t.status === "in_progress").length;
    const review = tasks.filter((t) => t.status === "review").length;
    const done = tasks.filter((t) => t.status === "done").length;
    const completionPercentage = total > 0 ? Math.round((done / total) * 100) : 0;
    res.json({
      projectId: parsed.data.id,
      projectName: project.name,
      total,
      todo,
      inProgress,
      review,
      done,
      completionPercentage,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get project progress");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
