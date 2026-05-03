import { Router } from "express";
import { db } from "@workspace/db";
import { membersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateMemberBody, UpdateMemberBody, UpdateMemberParams, DeleteMemberParams } from "@workspace/api-zod";

const router = Router();

router.get("/members", async (req, res) => {
  try {
    const members = await db.select().from(membersTable).orderBy(membersTable.name);
    res.json(members.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })));
  } catch (err) {
    req.log.error({ err }, "Failed to list members");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/members", async (req, res) => {
  const parsed = CreateMemberBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }
  try {
    const [member] = await db.insert(membersTable).values(parsed.data).returning();
    res.status(201).json({ ...member, createdAt: member.createdAt.toISOString() });
  } catch (err) {
    req.log.error({ err }, "Failed to create member");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/members/:id", async (req, res) => {
  const paramsParsed = UpdateMemberParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateMemberBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.issues });
    return;
  }
  try {
    const [updated] = await db
      .update(membersTable)
      .set(bodyParsed.data)
      .where(eq(membersTable.id, paramsParsed.data.id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: "Member not found" });
      return;
    }
    res.json({ ...updated, createdAt: updated.createdAt.toISOString() });
  } catch (err) {
    req.log.error({ err }, "Failed to update member");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/members/:id", async (req, res) => {
  const parsed = DeleteMemberParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    await db.delete(membersTable).where(eq(membersTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete member");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
