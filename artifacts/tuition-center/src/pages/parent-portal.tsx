import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useListStudents, useGetStudentPerformance, useGetStudentReportCard, useListAttendance, useListAssignments, getGetStudentPerformanceQueryKey, getGetStudentReportCardQueryKey } from "@workspace/api-client-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { UserCheck, TrendingUp, CalendarCheck, FileText, Award } from "lucide-react";

const statusColors: Record<string, string> = {
  present: "bg-green-100 text-green-700",
  absent: "bg-red-100 text-red-700",
  late: "bg-amber-100 text-amber-700",
  excused: "bg-blue-100 text-blue-700",
};

export default function ParentPortalPage() {
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const { data: students } = useListStudents();
  const studentId = selectedStudentId ? parseInt(selectedStudentId) : undefined;
  const { data: perf } = useGetStudentPerformance(studentId!, { query: { enabled: !!studentId, queryKey: getGetStudentPerformanceQueryKey(studentId!) } });
  const { data: report } = useGetStudentReportCard(studentId!, { query: { enabled: !!studentId, queryKey: getGetStudentReportCardQueryKey(studentId!) } });
  const { data: attendance } = useListAttendance({ studentId });
  const { data: assignments } = useListAssignments();
  const selectedStudent = students?.find(s => s.id === studentId);

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Parent Portal</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Monitor your child's academic progress</p>
        </div>

        <div className="max-w-sm">
          <Select onValueChange={v => setSelectedStudentId(v)}>
            <SelectTrigger data-testid="select-student">
              <SelectValue placeholder="Select student" />
            </SelectTrigger>
            <SelectContent>
              {(students ?? []).map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {!selectedStudentId && (
          <div className="text-center py-20 text-muted-foreground">
            <UserCheck className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">Select a student to view their progress</p>
          </div>
        )}

        {selectedStudent && (
          <div className="space-y-6">
            {/* Student summary */}
            <Card className="border border-card-border shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <span className="text-xl font-bold text-primary">{selectedStudent.name.charAt(0)}</span>
                  </div>
                  <div className="flex-1">
                    <h2 className="text-lg font-bold text-foreground">{selectedStudent.name}</h2>
                    <Badge variant="secondary">{selectedStudent.className}</Badge>
                  </div>
                  <div className="flex gap-3">
                    <div className="text-center px-4 py-3 bg-muted rounded-xl">
                      <p className="text-xl font-bold text-foreground">{selectedStudent.attendanceRate ?? "—"}%</p>
                      <p className="text-xs text-muted-foreground">Attendance</p>
                    </div>
                    <div className="text-center px-4 py-3 bg-muted rounded-xl">
                      <p className="text-xl font-bold text-foreground">{selectedStudent.averageGrade ?? "—"}%</p>
                      <p className="text-xs text-muted-foreground">Avg Grade</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Performance chart */}
              {perf && perf.gradeHistory.length > 0 && (
                <Card className="border border-card-border shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Grade History</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={180}>
                      <LineChart data={perf.gradeHistory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,13%,92%)" />
                        <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" />
                        <Tooltip formatter={(v) => [`${v}%`, "Score"]} />
                        <Line type="monotone" dataKey="value" stroke="hsl(222,47%,32%)" strokeWidth={2} dot={{ r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

              {/* AI prediction */}
              {perf && (
                <Card className={`border shadow-sm ${perf.riskLevel === "high" ? "border-red-200 bg-red-50" : perf.riskLevel === "medium" ? "border-amber-200 bg-amber-50" : "border-green-200 bg-green-50"}`}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold">Performance Prediction</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${perf.riskLevel === "high" ? "bg-red-100 text-red-700" : perf.riskLevel === "medium" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}`}>
                        {perf.riskLevel} risk
                      </span>
                      <p className="text-sm font-medium text-foreground">{perf.prediction}</p>
                    </div>
                    <p className="text-sm text-muted-foreground">{perf.recommendation}</p>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Recent attendance */}
            <Card className="border border-card-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2"><CalendarCheck className="w-4 h-4" /> Recent Attendance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {(attendance ?? []).slice(0, 20).map(a => (
                    <div key={a.id} className="flex flex-col items-center gap-1">
                      <span className="text-xs text-muted-foreground">{a.date.slice(5)}</span>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded ${statusColors[a.status] ?? "bg-gray-100 text-gray-700"}`}>
                        {a.status.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  ))}
                  {!attendance?.length && <p className="text-sm text-muted-foreground">No attendance records</p>}
                </div>
              </CardContent>
            </Card>

            {/* Report card */}
            {report && (
              <Card className="border border-card-border shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2"><Award className="w-4 h-4" /> Report Card — {report.period}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 mb-4">
                    {report.grades.map((g, i) => (
                      <div key={i} className="flex items-center gap-3 py-1.5">
                        <p className="text-sm text-foreground flex-1">{g.subject}</p>
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-muted rounded-full h-1.5">
                            <div className="h-1.5 rounded-full bg-primary" style={{ width: `${g.percentage}%` }} />
                          </div>
                          <span className="text-sm font-bold text-foreground w-10 text-right">{g.percentage}%</span>
                          <span className={`text-xs font-bold w-6 ${g.percentage >= 70 ? "text-green-600" : g.percentage >= 50 ? "text-amber-600" : "text-red-600"}`}>{g.grade}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-3 pt-3 border-t border-border">
                    <div className="px-3 py-2 bg-muted rounded-lg text-center">
                      <p className="text-xs text-muted-foreground">Overall</p>
                      <p className="text-lg font-bold text-foreground">{report.overallAverage}%</p>
                    </div>
                    <div className="flex-1 px-3 py-2 bg-muted rounded-lg">
                      <p className="text-xs text-muted-foreground">Remarks</p>
                      <p className="text-sm font-medium text-foreground">{report.remarks}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Assignments */}
            <Card className="border border-card-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2"><FileText className="w-4 h-4" /> Assignments & Announcements</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {(assignments ?? []).filter(a => a.classId === selectedStudent.classId).slice(0, 5).map(a => (
                    <div key={a.id} className="flex items-start gap-3 py-2 border-b border-border last:border-0">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded flex-shrink-0 mt-0.5 ${a.type === "announcement" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}>
                        {a.type === "announcement" ? "Notice" : "Task"}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-foreground">{a.title}</p>
                        {a.description && <p className="text-xs text-muted-foreground">{a.description}</p>}
                        {a.dueDate && <p className="text-xs text-muted-foreground mt-0.5">Due: {a.dueDate}</p>}
                      </div>
                    </div>
                  ))}
                  {!assignments?.filter(a => a.classId === selectedStudent.classId).length && (
                    <p className="text-sm text-muted-foreground text-center py-4">No assignments for this class</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}
