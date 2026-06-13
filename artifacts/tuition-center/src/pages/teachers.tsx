import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useListTeachers, useCreateTeacher, useDeleteTeacher, getListTeachersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Trash2, Mail, Phone, BookOpen, GraduationCap } from "lucide-react";
import { useForm } from "react-hook-form";

interface TeacherForm { name: string; email: string; phone: string; subject: string; qualifications: string; }

const subjectColors: Record<string, string> = {
  Mathematics: "bg-blue-100 text-blue-700",
  Science: "bg-green-100 text-green-700",
  English: "bg-purple-100 text-purple-700",
  History: "bg-amber-100 text-amber-700",
};

export default function TeachersPage() {
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const { data: teachers, isLoading } = useListTeachers({ search: search || undefined });
  const createTeacher = useCreateTeacher();
  const deleteTeacher = useDeleteTeacher();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { register, handleSubmit, reset } = useForm<TeacherForm>();

  const onSubmit = (data: TeacherForm) => {
    createTeacher.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTeachersQueryKey() });
        toast({ title: "Teacher added successfully" });
        setShowCreate(false);
        reset();
      },
      onError: () => toast({ title: "Failed to add teacher", variant: "destructive" }),
    });
  };

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Remove ${name}?`)) return;
    deleteTeacher.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTeachersQueryKey() });
        toast({ title: "Teacher removed" });
      },
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Teachers</h1>
            <p className="text-muted-foreground text-sm mt-0.5">{teachers?.length ?? 0} teaching staff</p>
          </div>
          <Button onClick={() => setShowCreate(true)} className="gap-2" data-testid="button-add-teacher">
            <Plus className="w-4 h-4" /> Add Teacher
          </Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input type="search" placeholder="Search teachers..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-40 bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(teachers ?? []).map(t => (
              <Card key={t.id} data-testid={`card-teacher-${t.id}`} className="border border-card-border shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                        <span className="text-sm font-bold text-white">{t.name.charAt(0)}</span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{t.name}</p>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${subjectColors[t.subject] ?? "bg-gray-100 text-gray-700"}`}>{t.subject}</span>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="w-7 h-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(t.id, t.name)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground"><Mail className="w-3 h-3" />{t.email}</div>
                    {t.phone && <div className="flex items-center gap-2 text-xs text-muted-foreground"><Phone className="w-3 h-3" />{t.phone}</div>}
                    {t.qualifications && <div className="flex items-center gap-2 text-xs text-muted-foreground"><GraduationCap className="w-3 h-3" />{t.qualifications}</div>}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground"><BookOpen className="w-3 h-3" />{t.classCount} class{t.classCount !== 1 ? "es" : ""}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
            {teachers?.length === 0 && (
              <div className="col-span-full text-center py-16 text-muted-foreground">
                <GraduationCap className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No teachers found</p>
              </div>
            )}
          </div>
        )}

        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Add New Teacher</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5 col-span-2">
                  <Label>Full Name</Label>
                  <Input {...register("name", { required: true })} placeholder="Sarah Johnson" />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input {...register("email", { required: true })} type="email" placeholder="sarah@school.com" />
                </div>
                <div className="space-y-1.5">
                  <Label>Phone</Label>
                  <Input {...register("phone")} placeholder="+1-555-0000" />
                </div>
                <div className="space-y-1.5">
                  <Label>Subject</Label>
                  <Input {...register("subject", { required: true })} placeholder="Mathematics" />
                </div>
                <div className="space-y-1.5">
                  <Label>Qualifications</Label>
                  <Input {...register("qualifications")} placeholder="M.Sc, B.Ed" />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)} className="flex-1">Cancel</Button>
                <Button type="submit" className="flex-1" disabled={createTeacher.isPending}>
                  {createTeacher.isPending ? "Adding..." : "Add Teacher"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
