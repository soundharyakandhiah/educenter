import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useGetDashboardStats, useGetAttendanceTrend, useGetGradeDistribution, useGetTopStudents, useGetAtRiskStudents } from "@workspace/api-client-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Legend } from "recharts";
import { Users, GraduationCap, BookOpen, TrendingUp, Award, Bell, CalendarCheck, AlertTriangle, ClipboardList } from "lucide-react";
import { Link } from "wouter";

function StatCard({ title, value, icon: Icon, color, trend }: { title: string; value: string | number; icon: React.ElementType; color: string; trend?: number }) {
  return (
    <Card className="border border-card-border shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">{title}</p>
            <p className="text-2xl font-bold text-foreground">{value}</p>
            {trend !== undefined && (
              <p className={`text-xs mt-1 font-medium ${trend >= 0 ? "text-green-600" : "text-red-500"}`}>
                {trend >= 0 ? "+" : ""}{trend}% vs last month
              </p>
            )}
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RiskBadge({ level }: { level: string }) {
  const styles: Record<string, string> = {
    high: "bg-red-100 text-red-700 border-red-200",
    medium: "bg-amber-100 text-amber-700 border-amber-200",
    low: "bg-green-100 text-green-700 border-green-200",
  };
  return <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${styles[level] || styles.low}`}>{level}</span>;
}

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: trend } = useGetAttendanceTrend();
  const { data: gradeDist } = useGetGradeDistribution();
  const { data: topStudents } = useGetTopStudents({ limit: 5 });
  const { data: atRisk } = useGetAtRiskStudents();

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Overview of your tuition center</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Students" value={stats?.totalStudents ?? "—"} icon={Users} color="bg-[hsl(222,47%,32%)]" trend={stats?.enrollmentTrend} />
          <StatCard title="Total Teachers" value={stats?.totalTeachers ?? "—"} icon={GraduationCap} color="bg-[hsl(217,91%,60%)]" />
          <StatCard title="Total Classes" value={stats?.totalClasses ?? "—"} icon={BookOpen} color="bg-green-500" />
          <StatCard title="Avg Grade" value={stats ? `${stats.averageGrade}%` : "—"} icon={Award} color="bg-amber-500" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Today's Attendance" value={stats ? `${stats.todayAttendanceRate}%` : "—"} icon={CalendarCheck} color="bg-teal-500" />
          <StatCard title="Upcoming Assessments" value={stats?.upcomingAssessments ?? "—"} icon={ClipboardList} color="bg-violet-500" />
          <StatCard title="Unread Notifications" value={stats?.recentNotifications ?? "—"} icon={Bell} color="bg-orange-500" />
          <StatCard title="At-Risk Students" value={atRisk?.length ?? "—"} icon={AlertTriangle} color="bg-red-500" />
        </div>

        {/* Charts */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="border border-card-border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-foreground">Attendance Trend (past 8 weeks)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={trend ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,13%,92%)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip formatter={(v) => [`${v}%`, "Attendance"]} />
                  <Line type="monotone" dataKey="value" stroke="hsl(222,47%,32%)" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border border-card-border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-foreground">Grade Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={gradeDist ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,13%,92%)" />
                  <XAxis dataKey="grade" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v, n, p) => [`${p.payload.count} students (${v}%)`, "Count"]} />
                  <Bar dataKey="percentage" fill="hsl(217,91%,60%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Bottom panels */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Top Students */}
          <Card className="border border-card-border shadow-sm">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">Top Performers</CardTitle>
              <Link href="/analytics"><span className="text-xs text-primary hover:underline cursor-pointer font-medium">View all</span></Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {(topStudents ?? []).map((s) => (
                  <div key={s.studentId} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                    <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                      {s.rank}
                    </span>
                    <div className="flex-1 min-w-0">
                      <Link href={`/students/${s.studentId}`}>
                        <p className="text-sm font-medium text-foreground truncate hover:text-primary cursor-pointer">{s.studentName}</p>
                      </Link>
                      <p className="text-xs text-muted-foreground">{s.className}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-foreground">{s.averageGrade}%</p>
                      <p className="text-xs text-muted-foreground">{s.attendanceRate}% att.</p>
                    </div>
                  </div>
                ))}
                {(!topStudents || topStudents.length === 0) && <p className="text-sm text-muted-foreground py-4 text-center">No data yet</p>}
              </div>
            </CardContent>
          </Card>

          {/* At-Risk Students */}
          <Card className="border border-card-border shadow-sm">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">At-Risk Students</CardTitle>
              <Link href="/analytics"><span className="text-xs text-primary hover:underline cursor-pointer font-medium">View all</span></Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {(atRisk ?? []).slice(0, 5).map((s) => (
                  <div key={s.studentId} className="py-2 border-b border-border last:border-0">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Link href={`/students/${s.studentId}`}>
                            <p className="text-sm font-medium text-foreground hover:text-primary cursor-pointer">{s.studentName}</p>
                          </Link>
                          <RiskBadge level={s.riskLevel} />
                        </div>
                        <p className="text-xs text-muted-foreground">{s.className}</p>
                      </div>
                      <p className="text-xs text-muted-foreground text-right">Score: {s.riskScore}</p>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {s.reasons.map((r, i) => (
                        <span key={i} className="text-xs bg-red-50 text-red-600 px-1.5 py-0.5 rounded">{r}</span>
                      ))}
                    </div>
                  </div>
                ))}
                {(!atRisk || atRisk.length === 0) && <p className="text-sm text-muted-foreground py-4 text-center">No at-risk students</p>}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
