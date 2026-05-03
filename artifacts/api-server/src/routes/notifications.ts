import { Router } from "express";
import { db } from "@workspace/db";
import {
  notificationsTable, projectSubscriptionsTable,
  membersTable, projectsTable, tasksTable,
} from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router = Router();

router.get("/notifications", async (req, res) => {
  const memberId = Number(req.query.memberId);
  if (!memberId) {
    res.status(400).json({ error: "memberId is required" });
    return;
  }
  const unreadOnly = req.query.unreadOnly === "true";
  try {
    let query = db
      .select()
      .from(notificationsTable)
      .where(
        unreadOnly
          ? and(eq(notificationsTable.memberId, memberId), eq(notificationsTable.isRead, false))
          : eq(notificationsTable.memberId, memberId),
      )
      .$dynamic();

    const rows = await query.orderBy(desc(notificationsTable.createdAt)).limit(50);
    res.json(rows.map(formatNotification));
  } catch (err) {
    req.log.error({ err }, "Failed to list notifications");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/notifications/:id/read", async (req, res) => {
  const id = Number(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    const [updated] = await db
      .update(notificationsTable)
      .set({ isRead: true })
      .where(eq(notificationsTable.id, id))
      .returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }
    res.json(formatNotification(updated));
  } catch (err) {
    req.log.error({ err }, "Failed to mark notification read");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/notifications/mark-all-read", async (req, res) => {
  const { memberId } = req.body;
  if (!memberId) { res.status(400).json({ error: "memberId is required" }); return; }
  try {
    const updated = await db
      .update(notificationsTable)
      .set({ isRead: true })
      .where(and(eq(notificationsTable.memberId, Number(memberId)), eq(notificationsTable.isRead, false)))
      .returning();
    res.json({ updated: updated.length });
  } catch (err) {
    req.log.error({ err }, "Failed to mark all read");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/projects/:id/subscribers", async (req, res) => {
  const projectId = Number(req.params.id);
  if (!projectId) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    const rows = await db
      .select({ memberId: projectSubscriptionsTable.memberId })
      .from(projectSubscriptionsTable)
      .where(eq(projectSubscriptionsTable.projectId, projectId));
    res.json(rows.map(r => r.memberId));
  } catch (err) {
    req.log.error({ err }, "Failed to get subscribers");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/projects/:id/subscribe", async (req, res) => {
  const projectId = Number(req.params.id);
  const { memberId } = req.body;
  if (!projectId || !memberId) { res.status(400).json({ error: "projectId and memberId required" }); return; }
  try {
    await db
      .insert(projectSubscriptionsTable)
      .values({ projectId, memberId: Number(memberId) })
      .onConflictDoNothing();
    res.status(201).json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to subscribe");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/projects/:id/subscribe", async (req, res) => {
  const projectId = Number(req.params.id);
  const { memberId } = req.body;
  if (!projectId || !memberId) { res.status(400).json({ error: "projectId and memberId required" }); return; }
  try {
    await db
      .delete(projectSubscriptionsTable)
      .where(
        and(
          eq(projectSubscriptionsTable.projectId, projectId),
          eq(projectSubscriptionsTable.memberId, Number(memberId)),
        ),
      );
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to unsubscribe");
    res.status(500).json({ error: "Internal server error" });
  }
});

function formatNotification(n: typeof notificationsTable.$inferSelect) {
  return {
    id: n.id,
    memberId: n.memberId,
    title: n.title,
    body: n.body,
    type: n.type,
    isRead: n.isRead,
    relatedProjectId: n.relatedProjectId ?? null,
    relatedTaskId: n.relatedTaskId ?? null,
    createdAt: n.createdAt.toISOString(),
  };
}

export default router;
