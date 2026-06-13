import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useListAssignments, useCreateAssignment, useDeleteAssignment, useListClasses, useListTeachers, getListAssignmentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, FileText, Megaphone, Calendar, User } from "lucide-react";
import { useForm } from "react-hook-form";

interface AssignmentForm { title: string; description: string; type: string; classId: string; teacherId: string; dueDate: string; }

export default function AssignmentsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [filterType, setFilterType] = useState<string>("");
  const [filterClass, setFilterClass] = useState<string>("");
  const { data: assignments, isLoading } = useListAssignments({
    type: filterType ? (filterType as "assignment" | "announcement") : undefined,
    classId: filterClass ? parseInt(filterClass) : undefined,
  });
  const { data: classes } = useListClasses();
  const { data: teachers } = useListTeachers();
  const createAssignment = useCreateAssignment();
  const deleteAssignment = useDeleteAssignment();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { register, handleSubmit, reset, setValue } = useForm<AssignmentForm>();

  const onSubmit = (data: AssignmentForm) => {
    createAssignment.mutate({ data: { ...data, classId: parseInt(data.classId), teacherId: parseInt(data.teacherId), type: data.type as "assignment" | "announcement", dueDate: data.dueDate || undefined } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAssignmentsQueryKey() });
        toast({ title: "Created successfully" });
        setShowCreate(false);
        reset();
      },
      onError: () => toast({ title: "Failed to create", variant: "destructive" }),
    });
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this item?")) return;
    deleteAssignment.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAssignmentsQueryKey() });
        toast({ title: "Deleted" });
      },
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Assignments & Announcements</h1>
            <p className="text-muted-foreground text-sm mt-0.5">{assignments?.length ?? 0} items</p>
          </div>
          <Button onClick={() => setShowCreate(true)} className="gap-2"><Plus className="w-4 h-4" /> Create</Button>
        </div>

        <div className="flex gap-3 flex-wrap">
          <Select onValueChange={v => setFilterType(v === "all" ? "" : v)}>
            <SelectTrigger className="w-44"><SelectValue placeholder="All types" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="assignment">Assignments</SelectItem>
              <SelectItem value="announcement">Announcements</SelectItem>
            </SelectContent>
          </Select>
          <Select onValueChange={v => setFilterClass(v === "all" ? "" : v)}>
            <SelectTrigger className="w-44"><SelectValue placeholder="All classes" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All classes</SelectItem>
              {(classes ?? []).map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />)}</div>
        ) : (
          <div className="space-y-3">
            {(assignments ?? []).map(a => (
              <Card key={a.id} className="border border-card-border shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${a.type === "announcement" ? "bg-amber-100" : "bg-blue-100"}`}>
                        {a.type === "announcement" ? <Megaphone className="w-4 h-4 text-amber-600" /> : <FileText className="w-4 h-4 text-blue-600" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <p className="text-sm font-semibold text-foreground">{a.title}</p>
                          <Badge variant="outline" className={`text-xs ${a.type === "announcement" ? "border-amber-200 text-amber-700" : "border-blue-200 text-blue-700"}`}>
                            {a.type}
                          </Badge>
                        </div>
                        {a.description && <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{a.description}</p>}
                        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><User className="w-3 h-3" />{a.teacherName}</span>
                          <span className="flex items-center gap-1"><FileText className="w-3 h-3" />{a.className}</span>
                          {a.dueDate && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />Due: {a.dueDate}</span>}
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="w-7 h-7 flex-shrink-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(a.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {assignments?.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">
                <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No assignments yet</p>
              </div>
            )}
          </div>
        )}

        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Create Assignment / Announcement</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input {...register("title", { required: true })} placeholder="Assignment title" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select onValueChange={v => setValue("type", v)}>
                    <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="assignment">Assignment</SelectItem>
                      <SelectItem value="announcement">Announcement</SelectItem>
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
                  <Label>Teacher</Label>
                  <Select onValueChange={v => setValue("teacherId", v)}>
                    <SelectTrigger><SelectValue placeholder="Select teacher" /></SelectTrigger>
                    <SelectContent>
                      {(teachers ?? []).map(t => <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Due Date</Label>
                  <Input {...register("dueDate")} type="date" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea {...register("description")} placeholder="Details..." rows={3} />
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)} className="flex-1">Cancel</Button>
                <Button type="submit" className="flex-1" disabled={createAssignment.isPending}>
                  {createAssignment.isPending ? "Creating..." : "Create"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
