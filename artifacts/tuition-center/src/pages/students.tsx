import { useState } from "react";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useListStudents, useCreateStudent, useDeleteStudent, useListClasses, getListStudentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Trash2, Eye, Users } from "lucide-react";
import { useForm } from "react-hook-form";

interface StudentForm {
  name: string; email: string; phone: string; classId: string;
  parentName: string; parentEmail: string; parentPhone: string;
}

function getGradeColor(grade: number | null | undefined) {
  if (!grade) return "bg-gray-100 text-gray-500";
  if (grade >= 80) return "bg-green-100 text-green-700";
  if (grade >= 60) return "bg-amber-100 text-amber-700";
  return "bg-red-100 text-red-700";
}

export default function StudentsPage() {
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const { data: students, isLoading } = useListStudents({ search: search || undefined });
  const { data: classes } = useListClasses();
  const createStudent = useCreateStudent();
  const deleteStudent = useDeleteStudent();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { register, handleSubmit, reset, setValue } = useForm<StudentForm>();

  const onSubmit = (data: StudentForm) => {
    createStudent.mutate({ data: { ...data, classId: parseInt(data.classId) } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
        toast({ title: "Student added successfully" });
        setShowCreate(false);
        reset();
      },
      onError: () => toast({ title: "Failed to add student", variant: "destructive" }),
    });
  };

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Delete ${name}?`)) return;
    deleteStudent.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
        toast({ title: "Student removed" });
      },
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Students</h1>
            <p className="text-muted-foreground text-sm mt-0.5">{students?.length ?? 0} enrolled students</p>
          </div>
          <Button onClick={() => setShowCreate(true)} className="gap-2" data-testid="button-add-student">
            <Plus className="w-4 h-4" /> Add Student
          </Button>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            data-testid="input-search"
            type="search"
            placeholder="Search students..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Students Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <div key={i} className="h-40 bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(students ?? []).map(s => (
              <Card key={s.id} data-testid={`card-student-${s.id}`} className="border border-card-border shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-bold text-primary">{s.name.charAt(0)}</span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{s.name}</p>
                        <p className="text-xs text-muted-foreground">{s.email}</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5 mb-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Class</span>
                      <Badge variant="secondary" className="text-xs">{s.className}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Attendance</span>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded ${(s.attendanceRate ?? null) !== null ? ((s.attendanceRate ?? 0) >= 75 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700") : "bg-gray-100 text-gray-500"}`}>
                        {(s.attendanceRate ?? null) !== null ? `${s.attendanceRate}%` : "N/A"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Avg Grade</span>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded ${getGradeColor(s.averageGrade)}`}>
                        {s.averageGrade !== null ? `${s.averageGrade}%` : "N/A"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Parent</span>
                      <span className="text-xs text-foreground">{s.parentName}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/students/${s.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs">
                        <Eye className="w-3.5 h-3.5" /> View
                      </Button>
                    </Link>
                    <Button
                      data-testid={`button-delete-student-${s.id}`}
                      variant="ghost" size="sm"
                      onClick={() => handleDelete(s.id, s.name)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {students?.length === 0 && (
              <div className="col-span-full text-center py-16 text-muted-foreground">
                <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No students found</p>
              </div>
            )}
          </div>
        )}

        {/* Create Dialog */}
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Student</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Full Name</Label>
                  <Input data-testid="input-student-name" {...register("name", { required: true })} placeholder="Alice Thompson" />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input {...register("email", { required: true })} type="email" placeholder="alice@student.com" />
                </div>
                <div className="space-y-1.5">
                  <Label>Phone</Label>
                  <Input {...register("phone")} placeholder="+1-555-0000" />
                </div>
                <div className="space-y-1.5">
                  <Label>Class</Label>
                  <Select onValueChange={v => setValue("classId", v)}>
                    <SelectTrigger data-testid="select-class">
                      <SelectValue placeholder="Select class" />
                    </SelectTrigger>
                    <SelectContent>
                      {(classes ?? []).map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="pt-2 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Parent / Guardian</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Parent Name</Label>
                    <Input {...register("parentName", { required: true })} placeholder="Robert Thompson" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Parent Email</Label>
                    <Input {...register("parentEmail", { required: true })} type="email" placeholder="robert@email.com" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Parent Phone</Label>
                    <Input {...register("parentPhone")} placeholder="+1-555-0000" />
                  </div>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)} className="flex-1">Cancel</Button>
                <Button type="submit" className="flex-1" disabled={createStudent.isPending}>
                  {createStudent.isPending ? "Adding..." : "Add Student"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
