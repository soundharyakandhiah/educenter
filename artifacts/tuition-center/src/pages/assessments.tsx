import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useListAssessments, useCreateAssessment, useGetAssessment, useListGrades, useSubmitGrades, useListClasses, useListStudents, getListAssessmentsQueryKey, getListGradesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, ClipboardList, ChevronDown, ChevronUp, Award } from "lucide-react";
import { useForm } from "react-hook-form";

interface AssessmentForm { title: string; type: string; classId: string; maxScore: string; date: string; description: string; }

const typeColors: Record<string, string> = {
  quiz: "bg-blue-100 text-blue-700",
  test: "bg-purple-100 text-purple-700",
  exam: "bg-red-100 text-red-700",
  assignment: "bg-green-100 text-green-700",
  project: "bg-amber-100 text-amber-700",
};

function GradesPanel({ assessmentId, maxScore, classId }: { assessmentId: number; maxScore: number; classId: number }) {
  const { data: grades } = useListGrades(assessmentId, { query: { queryKey: getListGradesQueryKey(assessmentId) } });
  const { data: students } = useListStudents({ classId });
  const submitGrades = useSubmitGrades();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [scores, setScores] = useState<Record<number, string>>({});

  const handleSave = () => {
    const gradeData = (students ?? []).map(s => {
      const score = parseFloat(scores[s.id] ?? "");
      const existing = grades?.find(g => g.studentId === s.id);
      return { studentId: s.id, score: isNaN(score) ? (existing?.score ?? 0) : score };
    });
    submitGrades.mutate({ id: assessmentId, data: { grades: gradeData } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGradesQueryKey(assessmentId) });
        toast({ title: "Grades saved" });
        setScores({});
      },
      onError: () => toast({ title: "Failed to save grades", variant: "destructive" }),
    });
  };

  const getScore = (studentId: number) => {
    if (scores[studentId] !== undefined) return scores[studentId];
    const existing = grades?.find(g => g.studentId === studentId);
    return existing ? String(existing.score) : "";
  };

  return (
    <div className="pt-3 border-t border-border mt-3">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Grades (max: {maxScore})</p>
        <Button size="sm" onClick={handleSave} disabled={submitGrades.isPending} className="h-7 text-xs gap-1">
          <Award className="w-3.5 h-3.5" /> {submitGrades.isPending ? "Saving..." : "Save Grades"}
        </Button>
      </div>
      <div className="space-y-1.5 max-h-56 overflow-y-auto">
        {(students ?? []).map(s => {
          const grade = grades?.find(g => g.studentId === s.id);
          const score = parseFloat(getScore(s.id));
          const pct = !isNaN(score) ? Math.round((score / maxScore) * 100) : null;
          return (
            <div key={s.id} className="flex items-center gap-3">
              <span className="text-xs text-foreground w-28 truncate flex-shrink-0">{s.name}</span>
              <Input
                type="number" min={0} max={maxScore} step={0.5}
                value={getScore(s.id)}
                onChange={e => setScores(prev => ({ ...prev, [s.id]: e.target.value }))}
                className="h-7 text-xs w-20 flex-shrink-0"
                placeholder={`/ ${maxScore}`}
              />
              {pct !== null && (
                <span className={`text-xs font-semibold ${pct >= 70 ? "text-green-600" : pct >= 50 ? "text-amber-600" : "text-red-600"}`}>
                  {pct}% {pct >= 90 ? "A+" : pct >= 80 ? "A" : pct >= 70 ? "B" : pct >= 60 ? "C" : pct >= 50 ? "D" : "F"}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AssessmentCard({ a }: { a: { id: number; title: string; type: string; classId: number; className: string; maxScore: number; date: string; description: string | null; averageScore: number | null } }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Card className="border border-card-border shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1 min-w-0 pr-3">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <p className="text-sm font-semibold text-foreground">{a.title}</p>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeColors[a.type] ?? "bg-gray-100 text-gray-700"}`}>{a.type}</span>
            </div>
            <p className="text-xs text-muted-foreground">{a.className} · {a.date}</p>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-xs text-muted-foreground">Max Score</p>
            <p className="text-sm font-bold text-foreground">{a.maxScore}</p>
            {a.averageScore !== null && <p className="text-xs text-muted-foreground">Avg: {a.averageScore}</p>}
          </div>
        </div>
        {a.description && <p className="text-xs text-muted-foreground mb-3">{a.description}</p>}
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-xs text-primary font-medium hover:underline"
        >
          {expanded ? <><ChevronUp className="w-3.5 h-3.5" /> Hide Grades</> : <><ChevronDown className="w-3.5 h-3.5" /> Enter Grades</>}
        </button>
        {expanded && <GradesPanel assessmentId={a.id} maxScore={a.maxScore} classId={a.classId} />}
      </CardContent>
    </Card>
  );
}

export default function AssessmentsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [filterClass, setFilterClass] = useState<string>("");
  const { data: assessments, isLoading } = useListAssessments({ classId: filterClass ? parseInt(filterClass) : undefined });
  const { data: classes } = useListClasses();
  const createAssessment = useCreateAssessment();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { register, handleSubmit, reset, setValue } = useForm<AssessmentForm>();

  const onSubmit = (data: AssessmentForm) => {
    createAssessment.mutate({ data: { ...data, classId: parseInt(data.classId), maxScore: parseFloat(data.maxScore), type: data.type as "quiz" | "test" | "exam" | "assignment" | "project" } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAssessmentsQueryKey() });
        toast({ title: "Assessment created" });
        setShowCreate(false);
        reset();
      },
      onError: () => toast({ title: "Failed to create assessment", variant: "destructive" }),
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Assessments</h1>
            <p className="text-muted-foreground text-sm mt-0.5">Manage quizzes, tests, and exams</p>
          </div>
          <Button onClick={() => setShowCreate(true)} className="gap-2">
            <Plus className="w-4 h-4" /> New Assessment
          </Button>
        </div>

        <div className="max-w-xs">
          <Select onValueChange={v => setFilterClass(v === "all" ? "" : v)}>
            <SelectTrigger><SelectValue placeholder="All classes" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All classes</SelectItem>
              {(classes ?? []).map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-muted rounded-xl animate-pulse" />)}</div>
        ) : (
          <div className="space-y-3">
            {(assessments ?? []).map(a => <AssessmentCard key={a.id} a={a as any} />)}
            {assessments?.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">
                <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No assessments yet</p>
              </div>
            )}
          </div>
        )}

        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Create Assessment</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input {...register("title", { required: true })} placeholder="Mid-term Exam" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select onValueChange={v => setValue("type", v)}>
                    <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                    <SelectContent>
                      {["quiz", "test", "exam", "assignment", "project"].map(t => (
                        <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Class</Label>
                  <Select onValueChange={v => setValue("classId", v)}>
                    <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                    <SelectContent>
                      {(classes ?? []).map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Max Score</Label>
                  <Input {...register("maxScore", { required: true })} type="number" placeholder="100" />
                </div>
                <div className="space-y-1.5">
                  <Label>Date</Label>
                  <Input {...register("date", { required: true })} type="date" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea {...register("description")} placeholder="Assessment details..." rows={2} />
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)} className="flex-1">Cancel</Button>
                <Button type="submit" className="flex-1" disabled={createAssessment.isPending}>
                  {createAssessment.isPending ? "Creating..." : "Create"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
