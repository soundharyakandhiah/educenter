import { Router } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq, or, isNull } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { CreateNotificationBody } from "@workspace/api-zod";

const router = Router();

function formatNotif(n: typeof notificationsTable.$inferSelect) {
  return {
    id: n.id, title: n.title, message: n.message, type: n.type,
    isRead: n.isRead, recipientId: n.recipientId ?? null,
    createdAt: n.createdAt.toISOString(),
  };
}

router.get("/", requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const notifications = await db.select().from(notificationsTable).where(
    or(isNull(notificationsTable.recipientId), eq(notificationsTable.recipientId, userId))
  ).orderBy(notificationsTable.createdAt);
  res.json(notifications.map(formatNotif).reverse());
});

router.post("/", requireAuth, async (req, res) => {
  const parsed = CreateNotificationBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const { title, message, type, recipientId } = parsed.data;
  const [n] = await db.insert(notificationsTable).values({
    title, message, type, recipientId: recipientId ?? null,
  }).returning();
  res.status(201).json(formatNotif(n));
});

router.patch("/:id/read", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [n] = await db.update(notificationsTable).set({ isRead: true }).where(eq(notificationsTable.id, id)).returning();
  if (!n) { res.status(404).json({ error: "Notification not found" }); return; }
  res.json(formatNotif(n));
});

export default router;
