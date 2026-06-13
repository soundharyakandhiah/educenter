import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useListClasses, useListStudents, useListAttendance, useMarkBulkAttendance, useGetAttendanceSummary, getListAttendanceQueryKey, getGetAttendanceSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { CalendarCheck, Save, CheckCircle, XCircle, Clock, FileCheck } from "lucide-react";

type AttendanceStatus = "present" | "absent" | "late" | "excused";

const statusConfig: Record<AttendanceStatus, { label: string; color: string; icon: React.ElementType }> = {
  present: { label: "Present", color: "bg-green-100 text-green-700 hover:bg-green-200 border-green-300", icon: CheckCircle },
  absent: { label: "Absent", color: "bg-red-100 text-red-700 hover:bg-red-200 border-red-300", icon: XCircle },
  late: { label: "Late", color: "bg-amber-100 text-amber-700 hover:bg-amber-200 border-amber-300", icon: Clock },
  excused: { label: "Excused", color: "bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-300", icon: FileCheck },
};

export default function AttendancePage() {
  const today = new Date().toISOString().split("T")[0];
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [attendance, setAttendance] = useState<Record<number, AttendanceStatus>>({});
  const { data: classes } = useListClasses();
  const { data: students } = useListStudents({ classId: selectedClass ? parseInt(selectedClass) : undefined });
  const { data: existing } = useListAttendance({ classId: selectedClass ? parseInt(selectedClass) : undefined, date: selectedDate });
  const { data: summary } = useGetAttendanceSummary({ classId: selectedClass ? parseInt(selectedClass) : undefined });
  const markBulk = useMarkBulkAttendance();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const getStatus = (studentId: number): AttendanceStatus => {
    if (attendance[studentId]) return attendance[studentId];
    const record = existing?.find(r => r.studentId === studentId);
    return (record?.status as AttendanceStatus) ?? "present";
  };

  const setStatus = (studentId: number, status: AttendanceStatus) => {
    setAttendance(prev => ({ ...prev, [studentId]: status }));
  };

  const handleSave = () => {
    if (!selectedClass) { toast({ title: "Please select a class", variant: "destructive" }); return; }
    const records = (students ?? []).map(s => ({ studentId: s.id, status: getStatus(s.id) }));
    markBulk.mutate({ data: { classId: parseInt(selectedClass), date: selectedDate, records } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAttendanceQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetAttendanceSummaryQueryKey() });
        toast({ title: "Attendance saved successfully" });
        setAttendance({});
      },
      onError: () => toast({ title: "Failed to save attendance", variant: "destructive" }),
    });
  };

  const markAll = (status: AttendanceStatus) => {
    const next: Record<number, AttendanceStatus> = {};
    (students ?? []).forEach(s => { next[s.id] = status; });
    setAttendance(next);
  };

  const counts = (students ?? []).reduce((acc, s) => {
    const st = getStatus(s.id);
    acc[st] = (acc[st] ?? 0) + 1;
    return acc;
  }, {} as Record<AttendanceStatus, number>);

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Attendance</h1>
            <p className="text-muted-foreground text-sm mt-0.5">Mark daily attendance for each class</p>
          </div>
          {selectedClass && students && students.length > 0 && (
            <Button onClick={handleSave} disabled={markBulk.isPending} className="gap-2">
              <Save className="w-4 h-4" /> {markBulk.isPending ? "Saving..." : "Save Attendance"}
            </Button>
          )}
        </div>

        {/* Controls */}
        <Card className="border border-card-border shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4">
              <div className="space-y-1.5 flex-1 min-w-36">
                <Label className="text-xs">Class</Label>
                <Select onValueChange={setSelectedClass}>
                  <SelectTrigger data-testid="select-class-attendance">
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    {(classes ?? []).map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 flex-1 min-w-36">
                <Label className="text-xs">Date</Label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              {selectedClass && students && students.length > 0 && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Mark All</Label>
                  <div className="flex gap-1">
                    {(["present", "absent", "late", "excused"] as AttendanceStatus[]).map(s => (
                      <button key={s} onClick={() => markAll(s)}
                        className={`text-xs px-2.5 py-1.5 rounded border font-medium transition-colors ${statusConfig[s].color}`}>
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Summary badges */}
        {selectedClass && students && students.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {(["present", "absent", "late", "excused"] as AttendanceStatus[]).map(s => {
              const Ic = statusConfig[s].icon;
              return (
                <div key={s} className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium ${statusConfig[s].color}`}>
                  <Ic className="w-4 h-4" />
                  {counts[s] ?? 0} {statusConfig[s].label}
                </div>
              );
            })}
          </div>
        )}

        {/* Student list */}
        {selectedClass && students && (
          <Card className="border border-card-border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <CalendarCheck className="w-4 h-4" />
                {classes?.find(c => c.id === parseInt(selectedClass))?.name} — {selectedDate}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {students.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground text-sm">No students in this class</p>
              ) : (
                <div className="divide-y divide-border">
                  {students.map(s => {
                    const status = getStatus(s.id);
                    return (
                      <div key={s.id} data-testid={`row-attendance-${s.id}`} className="flex items-center gap-4 py-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-bold text-primary">{s.name.charAt(0)}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">{s.name}</p>
                          <p className="text-xs text-muted-foreground">{s.email}</p>
                        </div>
                        <div className="flex gap-1">
                          {(["present", "absent", "late", "excused"] as AttendanceStatus[]).map(st => (
                            <button key={st} onClick={() => setStatus(s.id, st)}
                              className={`text-xs px-2.5 py-1.5 rounded border font-medium transition-all ${status === st ? statusConfig[st].color + " ring-2 ring-offset-1 ring-current" : "bg-background text-muted-foreground border-border hover:bg-muted"}`}>
                              {st.charAt(0).toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {!selectedClass && (
          <div className="text-center py-16 text-muted-foreground">
            <CalendarCheck className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium">Select a class to mark attendance</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
