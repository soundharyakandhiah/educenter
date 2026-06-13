import { useParams } from "wouter";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useGetStudent, useGetStudentPerformance, useGetStudentReportCard, getGetStudentQueryKey, getGetStudentPerformanceQueryKey, getGetStudentReportCardQueryKey } from "@workspace/api-client-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { Link } from "wouter";
import { ArrowLeft, AlertTriangle, TrendingUp, User, Phone, Mail, Calendar, Printer } from "lucide-react";

function RiskBadge({ level }: { level: string }) {
  const styles: Record<string, string> = {
    high: "bg-red-100 text-red-700",
    medium: "bg-amber-100 text-amber-700",
    low: "bg-green-100 text-green-700",
  };
  return <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${styles[level] ?? styles.low}`}>{level} risk</span>;
}

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const studentId = parseInt(id!);
  const { data: student, isLoading } = useGetStudent(studentId, { query: { enabled: !!studentId, queryKey: getGetStudentQueryKey(studentId) } });
  const { data: perf } = useGetStudentPerformance(studentId, { query: { enabled: !!studentId, queryKey: getGetStudentPerformanceQueryKey(studentId) } });
  const { data: report } = useGetStudentReportCard(studentId, { query: { enabled: !!studentId, queryKey: getGetStudentReportCardQueryKey(studentId) } });

  if (isLoading) return <Layout><div className="h-64 bg-muted rounded-xl animate-pulse" /></Layout>;
  if (!student) return <Layout><div className="text-center py-16 text-muted-foreground">Student not found</div></Layout>;

  return (
    <Layout>
      <div className="space-y-6 max-w-4xl">
        <div className="flex items-center gap-4">
          <Link href="/students">
            <Button variant="ghost" size="sm" className="gap-2"><ArrowLeft className="w-4 h-4" /> Back</Button>
          </Link>
        </div>

        {/* Profile */}
        <Card className="border border-card-border shadow-sm">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                <span className="text-2xl font-bold text-primary">{student.name.charAt(0)}</span>
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h1 className="text-xl font-bold text-foreground">{student.name}</h1>
                  {perf && <RiskBadge level={perf.riskLevel} />}
                </div>
                <Badge variant="secondary" className="mb-3">{student.className}</Badge>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Mail className="w-3.5 h-3.5" /><span className="truncate">{student.email}</span>
                  </div>
                  {student.phone && <div className="flex items-center gap-1.5 text-sm text-muted-foreground"><Phone className="w-3.5 h-3.5" /><span>{student.phone}</span></div>}
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground"><Calendar className="w-3.5 h-3.5" /><span>Enrolled {student.enrollmentDate}</span></div>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground"><User className="w-3.5 h-3.5" /><span>{student.parentName}</span></div>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="text-center px-4 py-3 bg-muted rounded-xl">
                  <p className="text-2xl font-bold text-foreground">{student.attendanceRate ?? "—"}%</p>
                  <p className="text-xs text-muted-foreground">Attendance</p>
                </div>
                <div className="text-center px-4 py-3 bg-muted rounded-xl">
                  <p className="text-2xl font-bold text-foreground">{student.averageGrade ?? "—"}%</p>
                  <p className="text-xs text-muted-foreground">Avg Grade</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI Prediction */}
        {perf && (
          <Card className={`border shadow-sm ${perf.riskLevel === "high" ? "border-red-200 bg-red-50" : perf.riskLevel === "medium" ? "border-amber-200 bg-amber-50" : "border-green-200 bg-green-50"}`}>
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className={`w-5 h-5 mt-0.5 flex-shrink-0 ${perf.riskLevel === "high" ? "text-red-500" : perf.riskLevel === "medium" ? "text-amber-500" : "text-green-500"}`} />
                <div>
                  <p className="font-semibold text-foreground text-sm">{perf.prediction}</p>
                  <p className="text-sm text-muted-foreground mt-1">{perf.recommendation}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Performance Chart */}
        {perf && perf.gradeHistory.length > 0 && (
          <Card className="border border-card-border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Grade History</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={perf.gradeHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,13%,92%)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip formatter={(v) => [`${v}%`, "Score"]} />
                  <Line type="monotone" dataKey="value" stroke="hsl(222,47%,32%)" strokeWidth={2} dot={{ r: 4, fill: "hsl(222,47%,32%)" }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Report Card */}
        {report && (
          <Card className="border border-card-border shadow-sm">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">Report Card — {report.period}</CardTitle>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5" /> Print
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 mb-4">
                {report.grades.map((g, i) => (
                  <div key={i} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{g.subject}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-32 bg-muted rounded-full h-2">
                        <div className="h-2 rounded-full bg-primary transition-all" style={{ width: `${g.percentage}%` }} />
                      </div>
                      <span className="text-sm font-bold text-foreground w-10 text-right">{g.percentage}%</span>
                      <span className={`text-xs font-bold w-8 text-right ${g.percentage >= 70 ? "text-green-600" : g.percentage >= 50 ? "text-amber-600" : "text-red-600"}`}>{g.grade}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-4 pt-2">
                <div className="px-4 py-3 bg-muted rounded-xl">
                  <p className="text-xs text-muted-foreground mb-1">Overall Average</p>
                  <p className="text-xl font-bold text-foreground">{report.overallAverage}%</p>
                </div>
                <div className="px-4 py-3 bg-muted rounded-xl">
                  <p className="text-xs text-muted-foreground mb-1">Attendance</p>
                  <p className="text-xl font-bold text-foreground">{report.attendanceRate}%</p>
                </div>
                <div className="flex-1 px-4 py-3 bg-muted rounded-xl">
                  <p className="text-xs text-muted-foreground mb-1">Remarks</p>
                  <p className="text-sm font-medium text-foreground">{report.remarks}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
