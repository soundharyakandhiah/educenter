import { Router } from "express";
import { db, teachersTable, classesTable } from "@workspace/db";
import { eq, ilike, count, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { CreateTeacherBody, UpdateTeacherBody } from "@workspace/api-zod";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  const search = req.query.search as string | undefined;
  let teachers = await db.select().from(teachersTable);
  if (search) {
    teachers = await db.select().from(teachersTable).where(
      sql`lower(${teachersTable.name}) like ${"%" + search.toLowerCase() + "%"}`
    );
  }
  const classCounts = await db
    .select({ teacherId: classesTable.teacherId, cnt: count() })
    .from(classesTable)
    .groupBy(classesTable.teacherId);
  const countMap = new Map(classCounts.map(c => [c.teacherId, Number(c.cnt)]));
  res.json(teachers.map(t => ({
    id: t.id, name: t.name, email: t.email, phone: t.phone ?? null,
    subject: t.subject, qualifications: t.qualifications ?? null,
    classCount: countMap.get(t.id) ?? 0,
    createdAt: t.createdAt.toISOString(),
  })));
});

router.post("/", requireAuth, async (req, res) => {
  const parsed = CreateTeacherBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { name, email, phone, subject, qualifications } = parsed.data;
  const [t] = await db.insert(teachersTable).values({ name, email, phone: phone ?? null, subject, qualifications: qualifications ?? null }).returning();
  res.status(201).json({ id: t.id, name: t.name, email: t.email, phone: t.phone ?? null, subject: t.subject, qualifications: t.qualifications ?? null, classCount: 0, createdAt: t.createdAt.toISOString() });
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [t] = await db.select().from(teachersTable).where(eq(teachersTable.id, id)).limit(1);
  if (!t) { res.status(404).json({ error: "Teacher not found" }); return; }
  const [cc] = await db.select({ cnt: count() }).from(classesTable).where(eq(classesTable.teacherId, id));
  res.json({ id: t.id, name: t.name, email: t.email, phone: t.phone ?? null, subject: t.subject, qualifications: t.qualifications ?? null, classCount: Number(cc?.cnt ?? 0), createdAt: t.createdAt.toISOString() });
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = UpdateTeacherBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const updates: Record<string, unknown> = {};
  const d = parsed.data as Record<string, unknown>;
  for (const k of ["name", "email", "phone", "subject", "qualifications"]) {
    if (d[k] !== undefined) updates[k === "phone" ? "phone" : k] = d[k];
  }
  const [t] = await db.update(teachersTable).set(updates).where(eq(teachersTable.id, id)).returning();
  if (!t) { res.status(404).json({ error: "Teacher not found" }); return; }
  const [cc] = await db.select({ cnt: count() }).from(classesTable).where(eq(classesTable.teacherId, id));
  res.json({ id: t.id, name: t.name, email: t.email, phone: t.phone ?? null, subject: t.subject, qualifications: t.qualifications ?? null, classCount: Number(cc?.cnt ?? 0), createdAt: t.createdAt.toISOString() });
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(teachersTable).where(eq(teachersTable.id, id));
  res.status(204).send();
});

export default router;
