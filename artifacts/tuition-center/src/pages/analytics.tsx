import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useGetAttendanceTrend, useGetGradeDistribution, useGetTopStudents, useGetAtRiskStudents, useListClasses } from "@workspace/api-client-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Legend, RadarChart, PolarGrid, PolarAngleAxis, Radar } from "recharts";
import { Link } from "wouter";
import { TrendingUp, Award, AlertTriangle } from "lucide-react";

function RiskBadge({ level }: { level: string }) {
  const styles: Record<string, string> = {
    high: "bg-red-100 text-red-700",
    medium: "bg-amber-100 text-amber-700",
    low: "bg-green-100 text-green-700",
  };
  return <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${styles[level] ?? styles.low}`}>{level}</span>;
}

export default function AnalyticsPage() {
  const [classId, setClassId] = useState<string>("");
  const { data: classes } = useListClasses();
  const { data: trend } = useGetAttendanceTrend({ weeks: 12, classId: classId ? parseInt(classId) : undefined });
  const { data: gradeDist } = useGetGradeDistribution({ classId: classId ? parseInt(classId) : undefined });
  const { data: topStudents } = useGetTopStudents({ limit: 10 });
  const { data: atRisk } = useGetAtRiskStudents();

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
            <p className="text-muted-foreground text-sm mt-0.5">Performance insights and trends</p>
          </div>
          <Select onValueChange={v => setClassId(v === "all" ? "" : v)}>
            <SelectTrigger className="w-48"><SelectValue placeholder="All classes" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All classes</SelectItem>
              {(classes ?? []).map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Charts row */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="border border-card-border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> Attendance Trend (12 weeks)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={trend ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,13%,92%)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip formatter={(v) => [`${v}%`, "Attendance Rate"]} />
                  <Line type="monotone" dataKey="value" stroke="hsl(222,47%,32%)" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border border-card-border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Award className="w-4 h-4" /> Grade Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={gradeDist ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,13%,92%)" />
                  <XAxis dataKey="grade" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip formatter={(v, n, p) => [`${p.payload.count} students`, p.payload.grade]} />
                  <Bar dataKey="percentage" radius={[4, 4, 0, 0]}>
                    {(gradeDist ?? []).map((entry, i) => {
                      const colors = ["#1e3a5f", "#2563eb", "#22c55e", "#f59e0b", "#f97316", "#ef4444"];
                      return <rect key={i} fill={colors[i % colors.length]} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Top Students Table */}
        <Card className="border border-card-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2"><Award className="w-4 h-4" /> Top Performing Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-10">Rank</th>
                    <th className="text-left py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Student</th>
                    <th className="text-left py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Class</th>
                    <th className="text-right py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Avg Grade</th>
                    <th className="text-right py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(topStudents ?? []).map(s => (
                    <tr key={s.studentId} className="hover:bg-muted/50 transition-colors">
                      <td className="py-3">
                        <span className={`inline-flex w-6 h-6 rounded-full items-center justify-center text-xs font-bold ${s.rank === 1 ? "bg-amber-100 text-amber-700" : s.rank === 2 ? "bg-gray-100 text-gray-700" : s.rank === 3 ? "bg-orange-100 text-orange-700" : "bg-muted text-muted-foreground"}`}>
                          {s.rank}
                        </span>
                      </td>
                      <td className="py-3">
                        <Link href={`/students/${s.studentId}`}>
                          <span className="font-medium text-foreground hover:text-primary cursor-pointer">{s.studentName}</span>
                        </Link>
                      </td>
                      <td className="py-3 text-muted-foreground">{s.className}</td>
                      <td className="py-3 text-right">
                        <span className={`font-bold ${s.averageGrade >= 80 ? "text-green-600" : s.averageGrade >= 60 ? "text-amber-600" : "text-red-600"}`}>
                          {s.averageGrade}%
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <span className={`font-medium ${s.attendanceRate >= 75 ? "text-green-600" : "text-red-600"}`}>
                          {s.attendanceRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(!topStudents || topStudents.length === 0) && (
                    <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">No data available</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* At-Risk Students */}
        <Card className="border border-card-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500" /> At-Risk Students</CardTitle>
          </CardHeader>
          <CardContent>
            {atRisk && atRisk.length > 0 ? (
              <div className="divide-y divide-border">
                {atRisk.map(s => (
                  <div key={s.studentId} className="py-3">
                    <div className="flex items-center gap-3 mb-1.5">
                      <Link href={`/students/${s.studentId}`}>
                        <span className="text-sm font-medium text-foreground hover:text-primary cursor-pointer">{s.studentName}</span>
                      </Link>
                      <RiskBadge level={s.riskLevel} />
                      <span className="text-xs text-muted-foreground ml-auto">{s.className}</span>
                      <span className="text-xs font-semibold text-muted-foreground">Risk: {s.riskScore}/100</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {s.reasons.map((r, i) => (
                        <span key={i} className="text-xs bg-red-50 text-red-600 border border-red-100 px-2 py-0.5 rounded">{r}</span>
                      ))}
                    </div>
                    <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${s.riskLevel === "high" ? "bg-red-500" : s.riskLevel === "medium" ? "bg-amber-500" : "bg-green-500"}`}
                        style={{ width: `${s.riskScore}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-muted-foreground">
                <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500 opacity-50" />
                <p className="text-sm font-medium">No at-risk students detected</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function CheckCircle({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}
