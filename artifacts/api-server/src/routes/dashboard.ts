import { Router } from "express";
import { db } from "@workspace/db";
import { projectsTable, tasksTable, membersTable, activityTable } from "@workspace/db";
import { sql, desc, eq, and } from "drizzle-orm";
import { GetRecentActivityQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/dashboard/summary", async (req, res) => {
  try {
    const now = new Date().toISOString().split("T")[0];

    const [projectStats] = await db
      .select({
        total: sql<number>`count(*)::int`,
        active: sql<number>`sum(case when ${projectsTable.status} = 'active' then 1 else 0 end)::int`,
        completed: sql<number>`sum(case when ${projectsTable.status} = 'completed' then 1 else 0 end)::int`,
      })
      .from(projectsTable);

    const [taskStats] = await db
      .select({
        total: sql<number>`count(*)::int`,
        todo: sql<number>`sum(case when ${tasksTable.status} = 'todo' then 1 else 0 end)::int`,
        inProgress: sql<number>`sum(case when ${tasksTable.status} = 'in_progress' then 1 else 0 end)::int`,
        done: sql<number>`sum(case when ${tasksTable.status} = 'done' then 1 else 0 end)::int`,
        overdue: sql<number>`sum(case when ${tasksTable.deadline} < ${now} and ${tasksTable.status} != 'done' then 1 else 0 end)::int`,
      })
      .from(tasksTable);

    const [memberStats] = await db.select({ total: sql<number>`count(*)::int` }).from(membersTable);

    const projectsByStatus = await db
      .select({
        status: projectsTable.status,
        count: sql<number>`count(*)::int`,
      })
      .from(projectsTable)
      .groupBy(projectsTable.status);

    const tasksByPriority = await db
      .select({
        priority: tasksTable.priority,
        count: sql<number>`count(*)::int`,
      })
      .from(tasksTable)
      .groupBy(tasksTable.priority);

    res.json({
      totalProjects: projectStats?.total ?? 0,
      activeProjects: projectStats?.active ?? 0,
      completedProjects: projectStats?.completed ?? 0,
      totalTasks: taskStats?.total ?? 0,
      todoTasks: taskStats?.todo ?? 0,
      inProgressTasks: taskStats?.inProgress ?? 0,
      doneTasks: taskStats?.done ?? 0,
      overdueTasks: taskStats?.overdue ?? 0,
      totalMembers: memberStats?.total ?? 0,
      projectsByStatus,
      tasksByPriority,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard summary");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/activity", async (req, res) => {
  const parsed = GetRecentActivityQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }
  const limit = parsed.data.limit ?? 20;
  const projectId = parsed.data.projectId ?? null;
  try {
    const whereClause = projectId
      ? eq(activityTable.projectId, projectId)
      : undefined;

    const activities = await db
      .select({
        id: activityTable.id,
        taskId: activityTable.taskId,
        projectId: activityTable.projectId,
        action: activityTable.action,
        oldValue: activityTable.oldValue,
        newValue: activityTable.newValue,
        memberId: activityTable.memberId,
        createdAt: activityTable.createdAt,
        taskTitle: tasksTable.title,
        projectName: projectsTable.name,
        memberName: membersTable.name,
      })
      .from(activityTable)
      .leftJoin(tasksTable, eq(activityTable.taskId, tasksTable.id))
      .leftJoin(projectsTable, eq(activityTable.projectId, projectsTable.id))
      .leftJoin(membersTable, eq(activityTable.memberId, membersTable.id))
      .where(whereClause)
      .orderBy(desc(activityTable.createdAt))
      .limit(limit);

    res.json(
      activities.map((a) => ({
        id: a.id,
        taskId: a.taskId,
        taskTitle: a.taskTitle ?? "",
        projectId: a.projectId,
        projectName: a.projectName ?? "",
        action: a.action,
        oldValue: a.oldValue ?? null,
        newValue: a.newValue ?? null,
        memberId: a.memberId ?? null,
        memberName: a.memberName ?? null,
        createdAt: a.createdAt.toISOString(),
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get activity");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/overdue", async (req, res) => {
  try {
    const now = new Date().toISOString().split("T")[0];
    const tasks = await db
      .select()
      .from(tasksTable)
      .where(sql`${tasksTable.deadline} < ${now} and ${tasksTable.status} != 'done'`)
      .orderBy(tasksTable.deadline);

    const enriched = await Promise.all(
      tasks.map(async (task) => {
        const [project] = await db
          .select({ name: projectsTable.name })
          .from(projectsTable)
          .where(sql`${projectsTable.id} = ${task.projectId}`);
        const assignee = task.assigneeId
          ? await db
              .select({ name: membersTable.name, avatarUrl: membersTable.avatarUrl })
              .from(membersTable)
              .where(sql`${membersTable.id} = ${task.assigneeId}`)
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
      }),
    );
    res.json(enriched);
  } catch (err) {
    req.log.error({ err }, "Failed to get overdue tasks");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
