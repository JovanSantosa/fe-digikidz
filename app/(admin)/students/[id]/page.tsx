"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Calendar,
  Phone,
  User,
  BookOpen,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStudent, useDeleteStudent } from "@/hooks/use-students";
import { useAgeGroups } from "@/hooks/use-age-groups";
import { useLevelsByAgeGroup, useUpdateLevel } from "@/hooks/use-levels";
import {
  useStudentProgress,
  useMarkProgress,
  useUnmarkProgress,
} from "@/hooks/use-progress";
import { ProgressTracker } from "@/components/students/progress-tracker";
import { getErrorMessage } from "@/lib/api";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function StudentDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const studentId = Number(id);
  const router = useRouter();
  const { data: student, isLoading } = useStudent(studentId);
  const deleteMut = useDeleteStudent();
  const { data: progress, refetch: refetchProgress } = useStudentProgress(studentId);
  const markMut = useMarkProgress(studentId);
  const unmarkMut = useUnmarkProgress(studentId);

  const [deleting, setDeleting] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [newAgeGroupId, setNewAgeGroupId] = useState<number | null>(null);
  const [newLevelId, setNewLevelId] = useState<number | null>(null);

  const { data: ageGroups } = useAgeGroups();
  const { data: levels } = useLevelsByAgeGroup(newAgeGroupId);
  const updateLevel = useUpdateLevel();

  const onDelete = async () => {
    try {
      await deleteMut.mutateAsync(studentId);
      toast.success("Siswa dihapus");
      router.push("/students");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openMove = () => {
    if (!student) return;
    setNewAgeGroupId(student.age_group_id ?? null);
    setNewLevelId(student.level_id ?? null);
    setMoveOpen(true);
  };

  const submitMove = async () => {
    if (!student) return;
    try {
      // Move = update student via the general update endpoint
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/students/${studentId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${typeof window !== "undefined" ? window.localStorage.getItem("auth_token") : ""}`,
          },
          body: JSON.stringify({
            name: student.name,
            birth_date: student.birth_date,
            gender: student.gender,
            parent_name: student.parent_name,
            parent_phone: student.parent_phone,
            age_group_id: newAgeGroupId,
            level_id: newLevelId,
            status: student.status,
            notes: student.notes,
          }),
        }
      );
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        throw new Error(j?.message ?? "Gagal memindahkan");
      }
      toast.success("Penempatan diperbarui");
      setMoveOpen(false);
      refetchProgress();
      router.refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleMark = async (week: number, completedAt: string, notes: string) => {
    if (!progress?.current_level) {
      toast.error("Siswa belum ditempatkan di level manapun");
      return;
    }
    try {
      await markMut.mutateAsync({
        level_id: progress.current_level.id,
        week,
        completed_at: completedAt,
        notes: notes || undefined,
      });
      toast.success(`Minggu ${week} ditandai selesai`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleUnmark = async (week: number) => {
    const historyItem = progress?.history.find((h) => h.week === week);
    if (!historyItem) return;
    try {
      await unmarkMut.mutateAsync(historyItem.id);
      toast.success(`Minggu ${week} dibatalkan`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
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

  const historyColumns: DataTableColumn<NonNullable<typeof progress>["history"][number]>[] = [
    {
      key: "week",
      header: "Minggu",
      render: (h) => (
        <div className="flex flex-col">
          <span className="font-medium">Minggu {h.absolute_week}</span>
          {h.level_name ? (
            <span className="text-xs text-muted-foreground">{h.level_name}</span>
          ) : null}
        </div>
      ),
    },
    {
      key: "date",
      header: "Tanggal Selesai",
      render: (h) => format(new Date(h.completed_at), "PPP", { locale: idLocale }),
    },
    {
      key: "notes",
      header: "Catatan",
      render: (h) => h.notes ?? <span className="text-muted-foreground">-</span>,
    },
    {
      key: "actions",
      header: "Aksi",
      className: "text-right",
      render: (h) => (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => handleUnmark(h.week)}
          disabled={unmarkMut.isPending}
          title="Batalkan"
        >
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/students">
          <ArrowLeft className="h-4 w-4" />
          Kembali ke daftar siswa
        </Link>
      </Button>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <div>
            <CardTitle className="text-xl">{student.name}</CardTitle>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={student.status === "active" ? "success" : "secondary"}>
                {student.status === "active" ? "Aktif" : "Tidak Aktif"}
              </Badge>
              {student.gender ? (
                <Badge variant="outline">{student.gender === "L" ? "Laki-laki" : "Perempuan"}</Badge>
              ) : null}
            </div>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/students/${studentId}/edit`}>
                <Pencil className="h-4 w-4" />
                Edit
              </Link>
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleting(true)}>
              <Trash2 className="h-4 w-4" />
              Hapus
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="space-y-1">
            <p className="text-muted-foreground flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Tanggal Lahir
            </p>
            <p>
              {student.birth_date
                ? format(new Date(student.birth_date), "PPP", { locale: idLocale })
                : "-"}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-muted-foreground flex items-center gap-2">
              <User className="h-4 w-4" />
              Orang Tua
            </p>
            <p>{student.parent_name ?? "-"}</p>
          </div>
          <div className="space-y-1">
            <p className="text-muted-foreground flex items-center gap-2">
              <Phone className="h-4 w-4" />
              No. HP
            </p>
            <p>{student.parent_phone ?? "-"}</p>
          </div>
          <div className="space-y-1">
            <p className="text-muted-foreground flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              Catatan
            </p>
            <p>{student.notes ?? "-"}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Penempatan Saat Ini</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {student.age_group?.name ?? "-"} · {student.level?.name ?? "-"}
              {student.level?.start_week != null && student.level?.end_week != null ? (
                <span className="ml-1">
                  · Minggu <span className="font-mono">{student.level.start_week}-{student.level.end_week}</span>
                </span>
              ) : null}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={openMove}>
            Pindah
          </Button>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Progress Tracker</CardTitle>
          <p className="text-sm text-muted-foreground">
            Tandai minggu yang sudah diselesaikan siswa
          </p>
        </CardHeader>
        <CardContent>
          {progress ? (
            <ProgressTracker
              progress={progress}
              onMark={handleMark}
              onUnmark={handleUnmark}
              isMarking={markMut.isPending}
              isUnmarking={unmarkMut.isPending}
            />
          ) : (
            <Skeleton className="h-32 w-full" />
          )}
        </CardContent>
      </Card>

      {progress && progress.history.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>History</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={historyColumns}
              data={progress.history}
              rowKey={(h) => h.id}
              emptyMessage="Belum ada history."
            />
          </CardContent>
        </Card>
      ) : null}

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Hapus Siswa"
        description={`Yakin ingin menghapus data siswa "${student.name}"?`}
        confirmText="Hapus"
        onConfirm={onDelete}
        isLoading={deleteMut.isPending}
      />

      <Dialog open={moveOpen} onOpenChange={setMoveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pindahkan Penempatan</DialogTitle>
            <DialogDescription>
              Ubah age group dan/atau level siswa. Progress di level lama tetap tersimpan di history.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Age Group</label>
              <Select
                value={newAgeGroupId != null ? String(newAgeGroupId) : "none"}
                onValueChange={(v) => {
                  setNewAgeGroupId(v === "none" ? null : Number(v));
                  setNewLevelId(null);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih age group" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— Tidak ada —</SelectItem>
                  {ageGroups?.map((ag) => (
                    <SelectItem key={ag.id} value={String(ag.id)}>
                      {ag.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Level</label>
              <Select
                value={newLevelId != null ? String(newLevelId) : "none"}
                onValueChange={(v) => setNewLevelId(v === "none" ? null : Number(v))}
                disabled={!newAgeGroupId}
              >
                <SelectTrigger>
                  <SelectValue placeholder={newAgeGroupId ? "Pilih level" : "Pilih age group dulu"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— Tidak ada —</SelectItem>
                  {levels?.map((lv) => (
                    <SelectItem key={lv.id} value={String(lv.id)}>
                      {lv.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoveOpen(false)}>
              Batal
            </Button>
            <Button onClick={submitMove}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
