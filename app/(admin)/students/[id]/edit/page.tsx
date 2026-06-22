"use client";

import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StudentForm, type StudentFormValues } from "@/components/students/student-form";
import { useStudent, useUpdateStudent } from "@/hooks/use-students";
import { getErrorMessage } from "@/lib/api";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function EditStudentPage({ params }: PageProps) {
  const { id } = use(params);
  const studentId = Number(id);
  const router = useRouter();
  const { data: student, isLoading } = useStudent(studentId);
  const updateMut = useUpdateStudent(studentId);

  const onSubmit = async (values: StudentFormValues) => {
    try {
      await updateMut.mutateAsync({
        name: values.name,
        birth_date: values.birth_date || null,
        gender: values.gender,
        parent_name: values.parent_name || null,
        parent_phone: values.parent_phone || null,
        age_group_id: values.age_group_id,
        level_id: values.level_id,
        status: values.status,
        notes: values.notes || null,
      });
      toast.success("Data siswa diperbarui");
      router.push(`/students/${studentId}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (!student) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Siswa tidak ditemukan.</p>
        <Button asChild className="mt-4">
          <Link href="/students">Kembali</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={`/students/${studentId}`}>
          <ArrowLeft className="h-4 w-4" />
          Kembali ke detail
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Edit Data Siswa</CardTitle>
        </CardHeader>
        <CardContent>
          <StudentForm
            id="edit-student"
            defaultValues={{
              name: student.name,
              birth_date: student.birth_date,
              gender: student.gender,
              parent_name: student.parent_name,
              parent_phone: student.parent_phone,
              age_group_id: student.age_group_id,
              level_id: student.level_id,
              status: student.status,
              notes: student.notes,
            }}
            onSubmit={onSubmit}
          />
          <div className="flex justify-end gap-2 pt-4 mt-4 border-t">
            <Button variant="outline" asChild>
              <Link href={`/students/${studentId}`}>Batal</Link>
            </Button>
            <Button
              type="submit"
              form="edit-student"
              disabled={updateMut.isPending}
            >
              {updateMut.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                "Simpan"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
