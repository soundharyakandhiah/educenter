import { Router } from "express";
import { db, assessmentsTable, gradesTable, studentsTable, classesTable } from "@workspace/db";
import { eq, avg, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { CreateAssessmentBody, SubmitGradesBody } from "@workspace/api-zod";

const router = Router();

function getLetterGrade(pct: number): string {
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B";
  if (pct >= 60) return "C";
  if (pct >= 50) return "D";
  return "F";
}

async function enrichAssessment(a: typeof assessmentsTable.$inferSelect) {
  const [cls] = await db.select().from(classesTable).where(eq(classesTable.id, a.classId)).limit(1);
  const [avgRow] = await db.select({ avg: avg(gradesTable.score) }).from(gradesTable).where(eq(gradesTable.assessmentId, a.id));
  return {
    id: a.id, title: a.title, type: a.type,
    classId: a.classId, className: cls?.name ?? "Unknown",
    maxScore: Number(a.maxScore), date: a.date, description: a.description ?? null,
    averageScore: avgRow?.avg ? Math.round(Number(avgRow.avg) * 10) / 10 : null,
    createdAt: a.createdAt.toISOString(),
  };
}

router.get("/", requireAuth, async (req, res) => {
  const classId = req.query.classId ? parseInt(req.query.classId as string) : undefined;
  const assessments = classId
    ? await db.select().from(assessmentsTable).where(eq(assessmentsTable.classId, classId))
    : await db.select().from(assessmentsTable);
  const enriched = await Promise.all(assessments.map(enrichAssessment));
  res.json(enriched);
});

router.post("/", requireAuth, async (req, res) => {
  const parsed = CreateAssessmentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const { title, type, classId, maxScore, date, description } = parsed.data;
  const [a] = await db.insert(assessmentsTable).values({
    title, type, classId, maxScore: String(maxScore), date, description: description ?? null
  }).returning();
  res.status(201).json(await enrichAssessment(a));
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [a] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, id)).limit(1);
  if (!a) { res.status(404).json({ error: "Assessment not found" }); return; }
  res.json(await enrichAssessment(a));
});

router.get("/:id/grades", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [assessment] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, id)).limit(1);
  if (!assessment) { res.status(404).json({ error: "Assessment not found" }); return; }
  const grades = await db.select().from(gradesTable).where(eq(gradesTable.assessmentId, id));
  const students = await db.select().from(studentsTable);
  const studentMap = new Map(students.map(s => [s.id, s.name]));
  const maxScore = Number(assessment.maxScore);
  res.json(grades.map(g => {
    const score = Number(g.score);
    const pct = Math.round((score / maxScore) * 100);
    return {
      id: g.id, assessmentId: g.assessmentId,
      studentId: g.studentId, studentName: studentMap.get(g.studentId) ?? "Unknown",
      score, maxScore, percentage: pct, letterGrade: getLetterGrade(pct),
      feedback: g.feedback ?? null, createdAt: g.createdAt.toISOString(),
    };
  }));
});

router.post("/:id/grades", requireAuth, async (req, res) => {
  const assessmentId = parseInt(req.params.id);
  const parsed = SubmitGradesBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const [assessment] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, assessmentId)).limit(1);
  if (!assessment) { res.status(404).json({ error: "Assessment not found" }); return; }
  const maxScore = Number(assessment.maxScore);
  const results = [];
  for (const g of parsed.data.grades) {
    const existing = await db.select().from(gradesTable).where(
      sql`${gradesTable.assessmentId} = ${assessmentId} AND ${gradesTable.studentId} = ${g.studentId}`
    ).limit(1);
    let record;
    if (existing.length > 0) {
      [record] = await db.update(gradesTable).set({ score: String(g.score), feedback: g.feedback ?? null }).where(eq(gradesTable.id, existing[0].id)).returning();
    } else {
      [record] = await db.insert(gradesTable).values({ assessmentId, studentId: g.studentId, score: String(g.score), feedback: g.feedback ?? null }).returning();
    }
    const score = Number(record.score);
    const pct = Math.round((score / maxScore) * 100);
    results.push({
      id: record.id, assessmentId, studentId: record.studentId, studentName: "Student",
      score, maxScore, percentage: pct, letterGrade: getLetterGrade(pct),
      feedback: record.feedback ?? null, createdAt: record.createdAt.toISOString(),
    });
  }
  res.status(201).json(results);
});

export default router;
