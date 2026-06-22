"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StudentForm, type StudentFormValues } from "@/components/students/student-form";
import { useCreateStudent } from "@/hooks/use-students";
import { getErrorMessage } from "@/lib/api";

export default function NewStudentPage() {
  const router = useRouter();
  const createMut = useCreateStudent();

  const onSubmit = async (values: StudentFormValues) => {
    try {
      const created = await createMut.mutateAsync({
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
      toast.success("Siswa ditambahkan");
      router.push(`/students/${created.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/students">
          <ArrowLeft className="h-4 w-4" />
          Kembali ke daftar siswa
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Tambah Siswa Baru</CardTitle>
        </CardHeader>
        <CardContent>
          <StudentForm id="new-student" onSubmit={onSubmit} />
          <div className="flex justify-end gap-2 pt-4 mt-4 border-t">
            <Button variant="outline" asChild>
              <Link href="/students">Batal</Link>
            </Button>
            <Button
              type="submit"
              form="new-student"
              disabled={createMut.isPending}
            >
              {createMut.isPending ? (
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
