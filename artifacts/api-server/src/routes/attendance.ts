import { Router } from "express";
import { db, attendanceTable, studentsTable, classesTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { MarkAttendanceBody, MarkBulkAttendanceBody } from "@workspace/api-zod";

const router = Router();

async function enrichRecord(a: typeof attendanceTable.$inferSelect) {
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, a.studentId)).limit(1);
  const [cls] = await db.select().from(classesTable).where(eq(classesTable.id, a.classId)).limit(1);
  return {
    id: a.id, studentId: a.studentId, studentName: student?.name ?? "Unknown",
    classId: a.classId, className: cls?.name ?? "Unknown",
    date: a.date, status: a.status, notes: a.notes ?? null,
    createdAt: a.createdAt.toISOString(),
  };
}

router.get("/summary", requireAuth, async (req, res) => {
  const classId = req.query.classId ? parseInt(req.query.classId as string) : undefined;
  const startDate = req.query.startDate as string | undefined;
  const endDate = req.query.endDate as string | undefined;

  let query = db.select().from(attendanceTable);
  const conditions = [];
  if (classId) conditions.push(eq(attendanceTable.classId, classId));
  if (startDate) conditions.push(sql`${attendanceTable.date} >= ${startDate}`);
  if (endDate) conditions.push(sql`${attendanceTable.date} <= ${endDate}`);
  const records = conditions.length > 0
    ? await db.select().from(attendanceTable).where(and(...conditions))
    : await db.select().from(attendanceTable);

  const total = records.length;
  const presentCount = records.filter(r => r.status === "present").length;
  const absentCount = records.filter(r => r.status === "absent").length;
  const lateCount = records.filter(r => r.status === "late").length;
  const excusedCount = records.filter(r => r.status === "excused").length;

  const studentMap = new Map<number, { present: number; absent: number; name: string }>();
  for (const r of records) {
    if (!studentMap.has(r.studentId)) studentMap.set(r.studentId, { present: 0, absent: 0, name: "" });
    const s = studentMap.get(r.studentId)!;
    if (r.status === "present" || r.status === "late") s.present++;
    else s.absent++;
  }
  const students = await db.select().from(studentsTable);
  const studentNameMap = new Map(students.map(s => [s.id, s.name]));
  const byStudent = Array.from(studentMap.entries()).map(([id, d]) => ({
    studentId: id, studentName: studentNameMap.get(id) ?? "Unknown",
    presentCount: d.present, absentCount: d.absent,
    rate: d.present + d.absent > 0 ? Math.round((d.present / (d.present + d.absent)) * 100) : 0,
  }));

  res.json({
    totalDays: total, presentCount, absentCount, lateCount, excusedCount,
    attendanceRate: total > 0 ? Math.round((presentCount / total) * 100) : 0,
    byStudent,
  });
});

router.get("/", requireAuth, async (req, res) => {
  const studentId = req.query.studentId ? parseInt(req.query.studentId as string) : undefined;
  const classId = req.query.classId ? parseInt(req.query.classId as string) : undefined;
  const date = req.query.date as string | undefined;
  const conditions = [];
  if (studentId) conditions.push(eq(attendanceTable.studentId, studentId));
  if (classId) conditions.push(eq(attendanceTable.classId, classId));
  if (date) conditions.push(eq(attendanceTable.date, date));
  const records = conditions.length > 0
    ? await db.select().from(attendanceTable).where(and(...conditions))
    : await db.select().from(attendanceTable);
  const enriched = await Promise.all(records.map(enrichRecord));
  res.json(enriched);
});

router.post("/", requireAuth, async (req, res) => {
  const parsed = MarkAttendanceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const { studentId, classId, date, status, notes } = parsed.data;
  const existing = await db.select().from(attendanceTable).where(
    and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.classId, classId), eq(attendanceTable.date, date))
  ).limit(1);
  let record;
  if (existing.length > 0) {
    [record] = await db.update(attendanceTable).set({ status, notes: notes ?? null }).where(eq(attendanceTable.id, existing[0].id)).returning();
  } else {
    [record] = await db.insert(attendanceTable).values({ studentId, classId, date, status, notes: notes ?? null }).returning();
  }
  res.status(201).json(await enrichRecord(record));
});

router.post("/bulk", requireAuth, async (req, res) => {
  const parsed = MarkBulkAttendanceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const { classId, date, records } = parsed.data;
  const results = [];
  for (const r of records) {
    const existing = await db.select().from(attendanceTable).where(
      and(eq(attendanceTable.studentId, r.studentId), eq(attendanceTable.classId, classId), eq(attendanceTable.date, date))
    ).limit(1);
    let record;
    if (existing.length > 0) {
      [record] = await db.update(attendanceTable).set({ status: r.status, notes: r.notes ?? null }).where(eq(attendanceTable.id, existing[0].id)).returning();
    } else {
      [record] = await db.insert(attendanceTable).values({ studentId: r.studentId, classId, date, status: r.status, notes: r.notes ?? null }).returning();
    }
    results.push(await enrichRecord(record));
  }
  res.status(201).json(results);
});

export default router;
