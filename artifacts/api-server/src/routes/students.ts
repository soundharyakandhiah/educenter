import { Router } from "express";
import { db, studentsTable, classesTable, attendanceTable, gradesTable, assessmentsTable } from "@workspace/db";
import { eq, and, avg, count, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { CreateStudentBody, UpdateStudentBody } from "@workspace/api-zod";

const router = Router();

async function enrichStudent(s: typeof studentsTable.$inferSelect) {
  const [cls] = await db.select().from(classesTable).where(eq(classesTable.id, s.classId)).limit(1);
  const attRecords = await db.select().from(attendanceTable).where(eq(attendanceTable.studentId, s.id));
  const attendanceRate = attRecords.length > 0
    ? Math.round((attRecords.filter(a => a.status === "present" || a.status === "late").length / attRecords.length) * 100)
    : null;
  const gradeRecords = await db.select().from(gradesTable).where(eq(gradesTable.studentId, s.id));
  let averageGrade: number | null = null;
  if (gradeRecords.length > 0) {
    const assessmentIds = [...new Set(gradeRecords.map(g => g.assessmentId))];
    let totalPct = 0;
    for (const aid of assessmentIds) {
      const [assessment] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, aid)).limit(1);
      const grade = gradeRecords.find(g => g.assessmentId === aid);
      if (assessment && grade) {
        totalPct += (Number(grade.score) / Number(assessment.maxScore)) * 100;
      }
    }
    averageGrade = Math.round(totalPct / assessmentIds.length);
  }
  return {
    id: s.id, name: s.name, email: s.email, phone: s.phone ?? null,
    enrollmentDate: s.enrollmentDate, classId: s.classId, className: cls?.name ?? "Unknown",
    parentName: s.parentName, parentEmail: s.parentEmail, parentPhone: s.parentPhone ?? null,
    attendanceRate, averageGrade, createdAt: s.createdAt.toISOString(),
  };
}

router.get("/", requireAuth, async (req, res) => {
  const search = req.query.search as string | undefined;
  const classId = req.query.classId ? parseInt(req.query.classId as string) : undefined;
  const conditions = [];
  if (classId) conditions.push(eq(studentsTable.classId, classId));
  if (search) conditions.push(sql`lower(${studentsTable.name}) like ${"%" + search.toLowerCase() + "%"}`);
  const students = conditions.length > 0
    ? await db.select().from(studentsTable).where(and(...conditions))
    : await db.select().from(studentsTable);
  const enriched = await Promise.all(students.map(enrichStudent));
  res.json(enriched);
});

router.post("/", requireAuth, async (req, res) => {
  const parsed = CreateStudentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const { name, email, phone, classId, parentName, parentEmail, parentPhone, enrollmentDate } = parsed.data;
  const [s] = await db.insert(studentsTable).values({
    name, email, phone: phone ?? null, classId, parentName, parentEmail,
    parentPhone: parentPhone ?? null, enrollmentDate: enrollmentDate ?? new Date().toISOString().split("T")[0],
  }).returning();
  res.status(201).json(await enrichStudent(s));
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [s] = await db.select().from(studentsTable).where(eq(studentsTable.id, id)).limit(1);
  if (!s) { res.status(404).json({ error: "Student not found" }); return; }
  res.json(await enrichStudent(s));
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = UpdateStudentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const d = parsed.data as Record<string, unknown>;
  const updates: Record<string, unknown> = {};
  for (const k of ["name", "email", "phone", "classId", "parentName", "parentEmail", "parentPhone"]) {
    if (d[k] !== undefined) updates[k] = d[k];
  }
  const [s] = await db.update(studentsTable).set(updates).where(eq(studentsTable.id, id)).returning();
  if (!s) { res.status(404).json({ error: "Student not found" }); return; }
  res.json(await enrichStudent(s));
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(studentsTable).where(eq(studentsTable.id, id));
  res.status(204).send();
});

router.get("/:id/performance", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [s] = await db.select().from(studentsTable).where(eq(studentsTable.id, id)).limit(1);
  if (!s) { res.status(404).json({ error: "Student not found" }); return; }
  const attRecords = await db.select().from(attendanceTable).where(eq(attendanceTable.studentId, id));
  const attendanceRate = attRecords.length > 0
    ? Math.round((attRecords.filter(a => a.status === "present" || a.status === "late").length / attRecords.length) * 100)
    : 0;
  const gradeRecords = await db.select().from(gradesTable).where(eq(gradesTable.studentId, id));
  const assessmentIds = [...new Set(gradeRecords.map(g => g.assessmentId))];
  const gradeHistory: { label: string; value: number }[] = [];
  let totalPct = 0;
  for (const aid of assessmentIds) {
    const [assessment] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, aid)).limit(1);
    const grade = gradeRecords.find(g => g.assessmentId === aid);
    if (assessment && grade) {
      const pct = Math.round((Number(grade.score) / Number(assessment.maxScore)) * 100);
      totalPct += pct;
      gradeHistory.push({ label: assessment.title, value: pct });
    }
  }
  const averageGrade = assessmentIds.length > 0 ? Math.round(totalPct / assessmentIds.length) : 0;
  let riskLevel: "low" | "medium" | "high" = "low";
  let prediction = "On track";
  let recommendation = "Keep up the good work!";
  if (attendanceRate < 60 || averageGrade < 50) {
    riskLevel = "high";
    prediction = "At risk of failing";
    recommendation = "Immediate intervention needed. Consider additional tutoring sessions and parent-teacher meeting.";
  } else if (attendanceRate < 75 || averageGrade < 65) {
    riskLevel = "medium";
    prediction = "Needs improvement";
    recommendation = "Monitor closely. Encourage regular attendance and additional practice.";
  }
  res.json({ studentId: id, studentName: s.name, attendanceRate, averageGrade, gradeHistory, prediction, riskLevel, recommendation });
});

router.get("/:id/report-card", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [s] = await db.select().from(studentsTable).where(eq(studentsTable.id, id)).limit(1);
  if (!s) { res.status(404).json({ error: "Student not found" }); return; }
  const [cls] = await db.select().from(classesTable).where(eq(classesTable.id, s.classId)).limit(1);
  const attRecords = await db.select().from(attendanceTable).where(eq(attendanceTable.studentId, id));
  const attendanceRate = attRecords.length > 0
    ? Math.round((attRecords.filter(a => a.status === "present" || a.status === "late").length / attRecords.length) * 100)
    : 0;
  const gradeRecords = await db.select().from(gradesTable).where(eq(gradesTable.studentId, id));
  const assessmentIds = [...new Set(gradeRecords.map(g => g.assessmentId))];
  const grades: { subject: string; score: number; maxScore: number; grade: string; percentage: number }[] = [];
  let totalPct = 0;
  for (const aid of assessmentIds) {
    const [assessment] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, aid)).limit(1);
    const grade = gradeRecords.find(g => g.assessmentId === aid);
    if (assessment && grade) {
      const score = Number(grade.score);
      const maxScore = Number(assessment.maxScore);
      const pct = Math.round((score / maxScore) * 100);
      totalPct += pct;
      const letterGrade = pct >= 90 ? "A+" : pct >= 80 ? "A" : pct >= 70 ? "B" : pct >= 60 ? "C" : pct >= 50 ? "D" : "F";
      grades.push({ subject: assessment.title, score, maxScore, grade: letterGrade, percentage: pct });
    }
  }
  const overallAverage = grades.length > 0 ? Math.round(totalPct / grades.length) : 0;
  const remarks = overallAverage >= 80 ? "Excellent performance. Keep it up!" :
    overallAverage >= 65 ? "Good performance. Room for improvement." :
    overallAverage >= 50 ? "Average performance. Needs more effort." : "Below average. Requires immediate attention.";
  res.json({
    studentId: id, studentName: s.name, className: cls?.name ?? "Unknown",
    period: new Date().getFullYear() + " - " + (new Date().getFullYear() + 1),
    grades, attendanceRate, overallAverage, remarks,
    generatedAt: new Date().toISOString(),
  });
});

export default router;
