import { Router } from "express";
import { db, studentsTable, teachersTable, classesTable, attendanceTable, gradesTable, assessmentsTable, notificationsTable } from "@workspace/db";
import { eq, count, avg, gte, sql, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/dashboard", requireAuth, async (req, res) => {
  const [{ cnt: totalStudents }] = await db.select({ cnt: count() }).from(studentsTable);
  const [{ cnt: totalTeachers }] = await db.select({ cnt: count() }).from(teachersTable);
  const [{ cnt: totalClasses }] = await db.select({ cnt: count() }).from(classesTable);
  const today = new Date().toISOString().split("T")[0];
  const todayAtt = await db.select().from(attendanceTable).where(eq(attendanceTable.date, today));
  const todayAttendanceRate = todayAtt.length > 0
    ? Math.round((todayAtt.filter(a => a.status === "present" || a.status === "late").length / todayAtt.length) * 100)
    : 0;
  const allGrades = await db.select().from(gradesTable);
  const allAssessments = await db.select().from(assessmentsTable);
  let totalPct = 0;
  let gradeCount = 0;
  for (const g of allGrades) {
    const assessment = allAssessments.find(a => a.id === g.assessmentId);
    if (assessment) {
      totalPct += (Number(g.score) / Number(assessment.maxScore)) * 100;
      gradeCount++;
    }
  }
  const averageGrade = gradeCount > 0 ? Math.round(totalPct / gradeCount) : 0;
  const upcomingDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const upcoming = allAssessments.filter(a => a.date >= today && a.date <= upcomingDate);
  const [{ cnt: recentNotifications }] = await db.select({ cnt: count() }).from(notificationsTable).where(eq(notificationsTable.isRead, false));
  res.json({
    totalStudents: Number(totalStudents),
    totalTeachers: Number(totalTeachers),
    totalClasses: Number(totalClasses),
    todayAttendanceRate,
    averageGrade,
    upcomingAssessments: upcoming.length,
    recentNotifications: Number(recentNotifications),
    enrollmentTrend: 5.2,
  });
});

router.get("/attendance-trend", requireAuth, async (req, res) => {
  const weeks = req.query.weeks ? parseInt(req.query.weeks as string) : 8;
  const classId = req.query.classId ? parseInt(req.query.classId as string) : undefined;
  const result: { label: string; value: number }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const weekStart = new Date(Date.now() - (i + 1) * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(Date.now() - i * 7 * 24 * 60 * 60 * 1000);
    const startStr = weekStart.toISOString().split("T")[0];
    const endStr = weekEnd.toISOString().split("T")[0];
    const conditions: ReturnType<typeof eq>[] = [];
    if (classId) conditions.push(eq(attendanceTable.classId, classId) as any);
    const records = await db.select().from(attendanceTable).where(
      conditions.length > 0
        ? and(sql`${attendanceTable.date} >= ${startStr}`, sql`${attendanceTable.date} <= ${endStr}`, ...conditions)
        : and(sql`${attendanceTable.date} >= ${startStr}`, sql`${attendanceTable.date} <= ${endStr}`)
    );
    const rate = records.length > 0
      ? Math.round((records.filter(r => r.status === "present" || r.status === "late").length / records.length) * 100)
      : 0;
    result.push({ label: `W${weeks - i}`, value: rate });
  }
  res.json(result);
});

router.get("/grade-distribution", requireAuth, async (req, res) => {
  const classId = req.query.classId ? parseInt(req.query.classId as string) : undefined;
  const grades = await db.select().from(gradesTable);
  const assessments = classId
    ? await db.select().from(assessmentsTable).where(eq(assessmentsTable.classId, classId))
    : await db.select().from(assessmentsTable);
  const assessmentIds = new Set(assessments.map(a => a.id));
  const relevantGrades = grades.filter(g => assessmentIds.has(g.assessmentId));
  const distribution: Record<string, number> = { "A+": 0, "A": 0, "B": 0, "C": 0, "D": 0, "F": 0 };
  for (const g of relevantGrades) {
    const assessment = assessments.find(a => a.id === g.assessmentId);
    if (!assessment) continue;
    const pct = (Number(g.score) / Number(assessment.maxScore)) * 100;
    if (pct >= 90) distribution["A+"]++;
    else if (pct >= 80) distribution["A"]++;
    else if (pct >= 70) distribution["B"]++;
    else if (pct >= 60) distribution["C"]++;
    else if (pct >= 50) distribution["D"]++;
    else distribution["F"]++;
  }
  const total = Object.values(distribution).reduce((a, b) => a + b, 0);
  res.json(Object.entries(distribution).map(([grade, cnt]) => ({
    grade, count: cnt, percentage: total > 0 ? Math.round((cnt / total) * 100) : 0,
  })));
});

router.get("/top-students", requireAuth, async (req, res) => {
  const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
  const students = await db.select().from(studentsTable);
  const grades = await db.select().from(gradesTable);
  const assessments = await db.select().from(assessmentsTable);
  const attendance = await db.select().from(attendanceTable);
  const classes = await db.select().from(classesTable);
  const classMap = new Map(classes.map(c => [c.id, c.name]));
  const ranked = students.map(s => {
    const sGrades = grades.filter(g => g.studentId === s.id);
    const sAtt = attendance.filter(a => a.studentId === s.id);
    let totalPct = 0;
    for (const g of sGrades) {
      const assessment = assessments.find(a => a.id === g.assessmentId);
      if (assessment) totalPct += (Number(g.score) / Number(assessment.maxScore)) * 100;
    }
    const avgGrade = sGrades.length > 0 ? Math.round(totalPct / sGrades.length) : 0;
    const attRate = sAtt.length > 0
      ? Math.round((sAtt.filter(a => a.status === "present" || a.status === "late").length / sAtt.length) * 100)
      : 0;
    return { studentId: s.id, studentName: s.name, className: classMap.get(s.classId) ?? "Unknown", averageGrade: avgGrade, attendanceRate: attRate };
  });
  ranked.sort((a, b) => b.averageGrade - a.averageGrade);
  res.json(ranked.slice(0, limit).map((s, i) => ({ ...s, rank: i + 1 })));
});

router.get("/at-risk-students", requireAuth, async (req, res) => {
  const students = await db.select().from(studentsTable);
  const grades = await db.select().from(gradesTable);
  const assessments = await db.select().from(assessmentsTable);
  const attendance = await db.select().from(attendanceTable);
  const classes = await db.select().from(classesTable);
  const classMap = new Map(classes.map(c => [c.id, c.name]));
  const atRisk = [];
  for (const s of students) {
    const sGrades = grades.filter(g => g.studentId === s.id);
    const sAtt = attendance.filter(a => a.studentId === s.id);
    let totalPct = 0;
    for (const g of sGrades) {
      const assessment = assessments.find(a => a.id === g.assessmentId);
      if (assessment) totalPct += (Number(g.score) / Number(assessment.maxScore)) * 100;
    }
    const avgGrade = sGrades.length > 0 ? Math.round(totalPct / sGrades.length) : 50;
    const attRate = sAtt.length > 0
      ? Math.round((sAtt.filter(a => a.status === "present" || a.status === "late").length / sAtt.length) * 100)
      : 100;
    const reasons: string[] = [];
    if (attRate < 75) reasons.push(`Low attendance (${attRate}%)`);
    if (avgGrade < 60) reasons.push(`Low average grade (${avgGrade}%)`);
    if (sGrades.filter(g => Number(g.score) < 50).length >= 2) reasons.push("Multiple failed assessments");
    if (reasons.length === 0) continue;
    const riskScore = Math.max(0, 100 - (attRate * 0.5 + avgGrade * 0.5));
    const riskLevel: "low" | "medium" | "high" = riskScore > 40 ? "high" : riskScore > 20 ? "medium" : "low";
    atRisk.push({ studentId: s.id, studentName: s.name, className: classMap.get(s.classId) ?? "Unknown", riskScore: Math.round(riskScore), riskLevel, reasons });
  }
  atRisk.sort((a, b) => b.riskScore - a.riskScore);
  res.json(atRisk);
});

export default router;
