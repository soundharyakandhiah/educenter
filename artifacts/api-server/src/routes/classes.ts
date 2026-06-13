import { Router } from "express";
import { db, classesTable, teachersTable, studentsTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { CreateClassBody, UpdateClassBody } from "@workspace/api-zod";

const router = Router();

async function enrichClass(cls: typeof classesTable.$inferSelect) {
  const [teacher] = await db.select().from(teachersTable).where(eq(teachersTable.id, cls.teacherId)).limit(1);
  const [{ cnt }] = await db.select({ cnt: count() }).from(studentsTable).where(eq(studentsTable.classId, cls.id));
  return {
    id: cls.id, name: cls.name, subject: cls.subject,
    teacherId: cls.teacherId, teacherName: teacher?.name ?? "Unknown",
    studentCount: Number(cnt), schedule: cls.schedule,
    description: cls.description ?? null, createdAt: cls.createdAt.toISOString(),
  };
}

router.get("/", requireAuth, async (req, res) => {
  const classes = await db.select().from(classesTable);
  const enriched = await Promise.all(classes.map(enrichClass));
  res.json(enriched);
});

router.post("/", requireAuth, async (req, res) => {
  const parsed = CreateClassBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const { name, subject, teacherId, schedule, description } = parsed.data;
  const [cls] = await db.insert(classesTable).values({ name, subject, teacherId, schedule, description: description ?? null }).returning();
  res.status(201).json(await enrichClass(cls));
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [cls] = await db.select().from(classesTable).where(eq(classesTable.id, id)).limit(1);
  if (!cls) { res.status(404).json({ error: "Class not found" }); return; }
  res.json(await enrichClass(cls));
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = UpdateClassBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const updates: Record<string, unknown> = {};
  const d = parsed.data as Record<string, unknown>;
  for (const k of ["name", "subject", "teacherId", "schedule", "description"]) {
    if (d[k] !== undefined) updates[k === "teacherId" ? "teacherId" : k] = d[k];
  }
  const [cls] = await db.update(classesTable).set(updates).where(eq(classesTable.id, id)).returning();
  if (!cls) { res.status(404).json({ error: "Class not found" }); return; }
  res.json(await enrichClass(cls));
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(classesTable).where(eq(classesTable.id, id));
  res.status(204).send();
});

export default router;
