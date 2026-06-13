import { Router } from "express";
import { db, assignmentsTable, classesTable, teachersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { CreateAssignmentBody, UpdateAssignmentBody } from "@workspace/api-zod";

const router = Router();

async function enrichAssignment(a: typeof assignmentsTable.$inferSelect) {
  const [cls] = await db.select().from(classesTable).where(eq(classesTable.id, a.classId)).limit(1);
  const [teacher] = await db.select().from(teachersTable).where(eq(teachersTable.id, a.teacherId)).limit(1);
  return {
    id: a.id, title: a.title, description: a.description ?? null,
    type: a.type, classId: a.classId, className: cls?.name ?? "Unknown",
    teacherId: a.teacherId, teacherName: teacher?.name ?? "Unknown",
    dueDate: a.dueDate ?? null, attachmentUrl: a.attachmentUrl ?? null,
    createdAt: a.createdAt.toISOString(),
  };
}

router.get("/", requireAuth, async (req, res) => {
  const classId = req.query.classId ? parseInt(req.query.classId as string) : undefined;
  const type = req.query.type as string | undefined;
  const conditions = [];
  if (classId) conditions.push(eq(assignmentsTable.classId, classId));
  if (type) conditions.push(eq(assignmentsTable.type, type));
  const assignments = conditions.length > 0
    ? await db.select().from(assignmentsTable).where(and(...conditions))
    : await db.select().from(assignmentsTable);
  const enriched = await Promise.all(assignments.map(enrichAssignment));
  res.json(enriched);
});

router.post("/", requireAuth, async (req, res) => {
  const parsed = CreateAssignmentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const { title, description, type, classId, teacherId, dueDate, attachmentUrl } = parsed.data;
  const [a] = await db.insert(assignmentsTable).values({
    title, description: description ?? null, type, classId, teacherId,
    dueDate: dueDate ?? null, attachmentUrl: attachmentUrl ?? null,
  }).returning();
  res.status(201).json(await enrichAssignment(a));
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [a] = await db.select().from(assignmentsTable).where(eq(assignmentsTable.id, id)).limit(1);
  if (!a) { res.status(404).json({ error: "Assignment not found" }); return; }
  res.json(await enrichAssignment(a));
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = UpdateAssignmentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const updates: Record<string, unknown> = {};
  const d = parsed.data as Record<string, unknown>;
  for (const k of ["title", "description", "dueDate", "attachmentUrl"]) {
    if (d[k] !== undefined) updates[k === "dueDate" ? "dueDate" : k === "attachmentUrl" ? "attachmentUrl" : k] = d[k];
  }
  const [a] = await db.update(assignmentsTable).set(updates).where(eq(assignmentsTable.id, id)).returning();
  if (!a) { res.status(404).json({ error: "Assignment not found" }); return; }
  res.json(await enrichAssignment(a));
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(assignmentsTable).where(eq(assignmentsTable.id, id));
  res.status(204).send();
});

export default router;
