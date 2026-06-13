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
import { useListClasses, useCreateClass, useDeleteClass, useListTeachers, getListClassesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, BookOpen, Users, Clock, GraduationCap } from "lucide-react";
import { useForm } from "react-hook-form";

interface ClassForm { name: string; subject: string; teacherId: string; schedule: string; description: string; }

const subjectColors: Record<string, string> = {
  Mathematics: "bg-blue-100 text-blue-700",
  Science: "bg-green-100 text-green-700",
  English: "bg-purple-100 text-purple-700",
  History: "bg-amber-100 text-amber-700",
};

export default function ClassesPage() {
  const [showCreate, setShowCreate] = useState(false);
  const { data: classes, isLoading } = useListClasses();
  const { data: teachers } = useListTeachers();
  const createClass = useCreateClass();
  const deleteClass = useDeleteClass();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { register, handleSubmit, reset, setValue } = useForm<ClassForm>();

  const onSubmit = (data: ClassForm) => {
    createClass.mutate({ data: { ...data, teacherId: parseInt(data.teacherId) } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListClassesQueryKey() });
        toast({ title: "Class created successfully" });
        setShowCreate(false);
        reset();
      },
      onError: () => toast({ title: "Failed to create class", variant: "destructive" }),
    });
  };

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Delete ${name}?`)) return;
    deleteClass.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListClassesQueryKey() });
        toast({ title: "Class deleted" });
      },
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Classes</h1>
            <p className="text-muted-foreground text-sm mt-0.5">{classes?.length ?? 0} active classes</p>
          </div>
          <Button onClick={() => setShowCreate(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Add Class
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...Array(5)].map((_, i) => <div key={i} className="h-44 bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(classes ?? []).map(c => (
              <Card key={c.id} className="border border-card-border shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{c.name}</p>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${subjectColors[c.subject] ?? "bg-gray-100 text-gray-700"}`}>{c.subject}</span>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="w-7 h-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(c.id, c.name)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <div className="space-y-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2"><GraduationCap className="w-3.5 h-3.5" /><span>{c.teacherName}</span></div>
                    <div className="flex items-center gap-2"><Users className="w-3.5 h-3.5" /><span>{c.studentCount} students</span></div>
                    <div className="flex items-center gap-2"><Clock className="w-3.5 h-3.5" /><span className="line-clamp-1">{c.schedule}</span></div>
                  </div>
                  {c.description && <p className="text-xs text-muted-foreground mt-2 pt-2 border-t border-border line-clamp-2">{c.description}</p>}
                </CardContent>
              </Card>
            ))}
            {classes?.length === 0 && (
              <div className="col-span-full text-center py-16 text-muted-foreground">
                <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No classes yet</p>
              </div>
            )}
          </div>
        )}

        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Add New Class</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5 col-span-2">
                  <Label>Class Name</Label>
                  <Input {...register("name", { required: true })} placeholder="Grade 10 Mathematics" />
                </div>
                <div className="space-y-1.5">
                  <Label>Subject</Label>
                  <Input {...register("subject", { required: true })} placeholder="Mathematics" />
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
                <div className="space-y-1.5 col-span-2">
                  <Label>Schedule</Label>
                  <Input {...register("schedule", { required: true })} placeholder="Mon/Wed/Fri 9:00-10:00 AM" />
                </div>
                <div className="space-y-1.5 col-span-2">
                  <Label>Description</Label>
                  <Textarea {...register("description")} placeholder="Class description..." rows={2} />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)} className="flex-1">Cancel</Button>
                <Button type="submit" className="flex-1" disabled={createClass.isPending}>
                  {createClass.isPending ? "Creating..." : "Create Class"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
