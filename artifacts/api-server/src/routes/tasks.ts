import { Router } from "express";
import { db } from "@workspace/db";
import { tasksTable, projectsTable, membersTable, activityTable, notificationsTable, projectSubscriptionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  CreateTaskBody,
  UpdateTaskBody,
  UpdateTaskParams,
  DeleteTaskParams,
  GetTaskParams,
  ListTasksQueryParams,
} from "@workspace/api-zod";

const router = Router();

async function enrichTask(task: typeof tasksTable.$inferSelect) {
  const [project] = await db.select({ name: projectsTable.name }).from(projectsTable).where(eq(projectsTable.id, task.projectId));
  const assignee = task.assigneeId
    ? await db
        .select({ name: membersTable.name, avatarUrl: membersTable.avatarUrl })
        .from(membersTable)
        .where(eq(membersTable.id, task.assigneeId))
        .then((r) => r[0])
    : null;
  return {
    id: task.id,
    title: task.title,
    description: task.description ?? null,
    status: task.status,
    priority: task.priority,
    deadline: task.deadline ?? null,
    projectId: task.projectId,
    projectName: project?.name ?? "",
    assigneeId: task.assigneeId ?? null,
    assigneeName: assignee?.name ?? null,
    assigneeAvatar: assignee?.avatarUrl ?? null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

router.get("/tasks", async (req, res) => {
  const parsed = ListTasksQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }
  try {
    const conditions = [];
    if (parsed.data.projectId) conditions.push(eq(tasksTable.projectId, parsed.data.projectId));
    if (parsed.data.assigneeId) conditions.push(eq(tasksTable.assigneeId, parsed.data.assigneeId));
    if (parsed.data.status) conditions.push(eq(tasksTable.status, parsed.data.status));
    if (parsed.data.priority) conditions.push(eq(tasksTable.priority, parsed.data.priority));

    const tasks = await db
      .select()
      .from(tasksTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(tasksTable.createdAt);

    const enriched = await Promise.all(tasks.map(enrichTask));
    res.json(enriched);
  } catch (err) {
    req.log.error({ err }, "Failed to list tasks");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/tasks", async (req, res) => {
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }
  try {
    const [task] = await db
      .insert(tasksTable)
      .values({
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        status: parsed.data.status ?? "todo",
        priority: parsed.data.priority ?? "medium",
        deadline: parsed.data.deadline ?? null,
        projectId: parsed.data.projectId,
        assigneeId: parsed.data.assigneeId ?? null,
      })
      .returning();

    // Log activity
    await db.insert(activityTable).values({
      taskId: task.id,
      projectId: task.projectId,
      action: "created",
      newValue: task.title,
    });

    // Notify project subscribers about new task
    await notifyProjectSubscribers(task.projectId, task.assigneeId ?? null, {
      title: "New task created",
      body: `"${task.title}" was added to the project.`,
      type: "task_created",
      relatedProjectId: task.projectId,
      relatedTaskId: task.id,
    });

    // Notify assignee specifically
    if (task.assigneeId) {
      await createNotification(task.assigneeId, {
        title: "Task assigned to you",
        body: `You have been assigned "${task.title}".`,
        type: "task_assigned",
        relatedProjectId: task.projectId,
        relatedTaskId: task.id,
      });
    }

    res.status(201).json(await enrichTask(task));
  } catch (err) {
    req.log.error({ err }, "Failed to create task");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/tasks/:id", async (req, res) => {
  const parsed = GetTaskParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const [task] = await db.select().from(tasksTable).where(eq(tasksTable.id, parsed.data.id));
    if (!task) {
      res.status(404).json({ error: "Task not found" });
      return;
    }
    res.json(await enrichTask(task));
  } catch (err) {
    req.log.error({ err }, "Failed to get task");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/tasks/:id", async (req, res) => {
  const paramsParsed = UpdateTaskParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateTaskBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.issues });
    return;
  }
  try {
    const [existing] = await db.select().from(tasksTable).where(eq(tasksTable.id, paramsParsed.data.id));
    if (!existing) {
      res.status(404).json({ error: "Task not found" });
      return;
    }

    const updateData: Partial<typeof tasksTable.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (bodyParsed.data.title !== undefined) updateData.title = bodyParsed.data.title;
    if (bodyParsed.data.description !== undefined) updateData.description = bodyParsed.data.description ?? null;
    if (bodyParsed.data.status !== undefined) updateData.status = bodyParsed.data.status;
    if (bodyParsed.data.priority !== undefined) updateData.priority = bodyParsed.data.priority;
    if (bodyParsed.data.deadline !== undefined) updateData.deadline = bodyParsed.data.deadline ?? null;
    if (bodyParsed.data.projectId !== undefined) updateData.projectId = bodyParsed.data.projectId;
    if (bodyParsed.data.assigneeId !== undefined) updateData.assigneeId = bodyParsed.data.assigneeId ?? null;

    const [updated] = await db
      .update(tasksTable)
      .set(updateData)
      .where(eq(tasksTable.id, paramsParsed.data.id))
      .returning();

    // Log activity for relevant changes
    const activityEntries: (typeof activityTable.$inferInsert)[] = [];

    if (bodyParsed.data.status && bodyParsed.data.status !== existing.status) {
      activityEntries.push({
        taskId: updated.id,
        projectId: updated.projectId,
        action: "status_changed",
        oldValue: existing.status,
        newValue: bodyParsed.data.status,
      });
    }
    if (bodyParsed.data.priority && bodyParsed.data.priority !== existing.priority) {
      activityEntries.push({
        taskId: updated.id,
        projectId: updated.projectId,
        action: "priority_changed",
        oldValue: existing.priority,
        newValue: bodyParsed.data.priority,
      });
    }
    if (bodyParsed.data.assigneeId !== undefined && bodyParsed.data.assigneeId !== existing.assigneeId) {
      activityEntries.push({
        taskId: updated.id,
        projectId: updated.projectId,
        action: "assignee_changed",
        oldValue: existing.assigneeId ? String(existing.assigneeId) : null,
        newValue: bodyParsed.data.assigneeId ? String(bodyParsed.data.assigneeId) : null,
      });
    }
    if (bodyParsed.data.title && bodyParsed.data.title !== existing.title) {
      activityEntries.push({
        taskId: updated.id,
        projectId: updated.projectId,
        action: "renamed",
        oldValue: existing.title,
        newValue: bodyParsed.data.title,
      });
    }

    if (activityEntries.length > 0) {
      await db.insert(activityTable).values(activityEntries);
    }

    // Notify new assignee if changed
    if (bodyParsed.data.assigneeId && bodyParsed.data.assigneeId !== existing.assigneeId) {
      await createNotification(bodyParsed.data.assigneeId, {
        title: "Task assigned to you",
        body: `You have been assigned "${updated.title}".`,
        type: "task_assigned",
        relatedProjectId: updated.projectId,
        relatedTaskId: updated.id,
      });
    }

    // Notify subscribers on status change
    if (bodyParsed.data.status && bodyParsed.data.status !== existing.status) {
      await notifyProjectSubscribers(updated.projectId, updated.assigneeId ?? null, {
        title: "Task status updated",
        body: `"${updated.title}" moved to ${bodyParsed.data.status.replace("_", " ")}.`,
        type: "status_changed",
        relatedProjectId: updated.projectId,
        relatedTaskId: updated.id,
      });
    }

    res.json(await enrichTask(updated));
  } catch (err) {
    req.log.error({ err }, "Failed to update task");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/tasks/:id", async (req, res) => {
  const parsed = DeleteTaskParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    await db.delete(tasksTable).where(eq(tasksTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete task");
    res.status(500).json({ error: "Internal server error" });
  }
});

async function createNotification(
  memberId: number,
  payload: { title: string; body: string; type: string; relatedProjectId?: number; relatedTaskId?: number },
) {
  try {
    await db.insert(notificationsTable).values({
      memberId,
      title: payload.title,
      body: payload.body,
      type: payload.type,
      relatedProjectId: payload.relatedProjectId ?? null,
      relatedTaskId: payload.relatedTaskId ?? null,
    });
  } catch {
    // non-critical — swallow
  }
}

async function notifyProjectSubscribers(
  projectId: number,
  excludeMemberId: number | null,
  payload: { title: string; body: string; type: string; relatedProjectId?: number; relatedTaskId?: number },
) {
  try {
    const subs = await db
      .select({ memberId: projectSubscriptionsTable.memberId })
      .from(projectSubscriptionsTable)
      .where(eq(projectSubscriptionsTable.projectId, projectId));
    for (const sub of subs) {
      if (sub.memberId !== excludeMemberId) {
        await createNotification(sub.memberId, payload);
      }
    }
  } catch {
    // non-critical — swallow
  }
}

export default router;
