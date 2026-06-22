"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  BookOpen,
  Download,
  ExternalLink,
  CheckCircle2,
  Circle,
  FileText,
  ListChecks,
  Plus,
  Users,
  UserMinus,
  Sparkles,
  AlertCircle,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormModal } from "@/components/ui/form-modal";
import { Separator } from "@/components/ui/separator";
import {
  useTeachingSession,
  useUpdateTeachingSession,
  useDeleteTeachingSession,
  useRemoveSessionStudent,
  useAddSessionStudent,
} from "@/hooks/use-teaching-sessions";
import { useStudents } from "@/hooks/use-students";
import { useMarkProgress } from "@/hooks/use-progress";
import { getErrorMessage } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import type { StudentSessionDetail } from "@/types/api";

export default function MengajarDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const sessionId = Number(id);
  const router = useRouter();

  const { data, isLoading } = useTeachingSession(sessionId);
  const updateMut = useUpdateTeachingSession();
  const deleteMut = useDeleteTeachingSession();
  const removeStudentMut = useRemoveSessionStudent();
  const addStudentMut = useAddSessionStudent();

  const [editingNotes, setEditingNotes] = useState(false);
  const [notesValue, setNotesValue] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [removingStudentId, setRemovingStudentId] = useState<number | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const { data: studentsData } = useStudents({ per_page: 100 });
  const allStudents = studentsData?.data ?? [];
  const sessionStudentIds = new Set(data?.students.map((s) => s.id) ?? []);
  const availableStudents = allStudents.filter((s) => !sessionStudentIds.has(s.id));

  // Cakupan hari ini: kelompokkan siswa per Age Group → Level → minggu (session_week).
  type CoverageLevel = {
    levelId: number;
    levelName: string;
    weeks: { week: number; count: number }[]; // distinct weeks, sorted asc
    total: number;
  };
  type CoverageAgeGroup = {
    ageGroupId: number | null;
    ageGroupName: string;
    levels: CoverageLevel[];
    total: number;
  };

  const coverageGroups: CoverageAgeGroup[] = useMemo(() => {
    if (!data) return [];
    const agMap = new Map<string, CoverageAgeGroup>();
    data.students.forEach((s) => {
      if (!s.level || s.session_week == null) return;
      const agKey = s.age_group ? `ag-${s.age_group.id}` : "ag-none";
      if (!agMap.has(agKey)) {
        agMap.set(agKey, {
          ageGroupId: s.age_group?.id ?? null,
          ageGroupName: s.age_group?.name ?? "Tanpa Age Group",
          levels: [],
          total: 0,
        });
      }
      const agGroup = agMap.get(agKey)!;
      let levelGroup = agGroup.levels.find((l) => l.levelId === s.level!.id);
      if (!levelGroup) {
        levelGroup = { levelId: s.level.id, levelName: s.level.name, weeks: [], total: 0 };
        agGroup.levels.push(levelGroup);
      }
      let weekEntry = levelGroup.weeks.find((w) => w.week === s.session_week);
      if (!weekEntry) {
        weekEntry = { week: s.session_week, count: 0 };
        levelGroup.weeks.push(weekEntry);
      }
      weekEntry.count += 1;
      levelGroup.total += 1;
      agGroup.total += 1;
    });
    // Sort deterministically
    agMap.forEach((g) => {
      g.levels.forEach((l) => {
        l.weeks.sort((a, b) => a.week - b.week);
      });
      g.levels.sort((a, b) => a.levelName.localeCompare(b.levelName));
    });
    return Array.from(agMap.values());
  }, [data]);

  const onSaveNotes = async () => {
    try {
      await updateMut.mutateAsync({
        id: sessionId,
        values: { notes: notesValue },
      });
      toast.success("Catatan disimpan");
      setEditingNotes(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onDelete = async () => {
    try {
      await deleteMut.mutateAsync(sessionId);
      toast.success("Sesi dihapus");
      router.push("/mengajar");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onRemoveStudent = async (studentId: number) => {
    try {
      await removeStudentMut.mutateAsync({ sessionId, studentId });
      toast.success("Siswa dihapus dari sesi");
      setRemovingStudentId(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onAddStudent = async (studentId: number) => {
    try {
      await addStudentMut.mutateAsync({ sessionId, studentId });
      toast.success("Siswa ditambahkan");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Sesi mengajar tidak ditemukan.</p>
        <Button asChild className="mt-4">
          <Link href="/mengajar">Kembali ke daftar</Link>
        </Button>
      </div>
    );
  }

  const isToday = new Date(data.session_date).toDateString() === new Date().toDateString();
  const isPast = new Date(data.session_date) < new Date(new Date().toDateString());

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/mengajar">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Kembali
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  {format(new Date(data.session_date), "PPP", { locale: idLocale })}
                </CardTitle>
                {isToday ? <Badge>Hari ini</Badge> : isPast ? <Badge variant="secondary">Sudah lewat</Badge> : <Badge variant="outline">Akan datang</Badge>}
              </div>
              {data.title ? <CardDescription className="text-base">{data.title}</CardDescription> : null}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => {
                setNotesValue(data.notes ?? "");
                setEditingNotes(true);
              }}>
                Edit Catatan
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setDeleting(true)} className="text-destructive">
                Hapus Sesi
              </Button>
            </div>
          </div>
        </CardHeader>
        {data.notes ? (
          <CardContent>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{data.notes}</p>
          </CardContent>
        ) : null}
      </Card>

      {coverageGroups.length > 0 ? (
        <Card>
          <CardHeader>
            <div className="flex items-start gap-2">
              <ListChecks className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <CardTitle>Cakupan Hari Ini</CardTitle>
                <CardDescription>
                  Materi yang dibahas untuk setiap kelompok, dikelompokkan per Age Group dan Level.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {coverageGroups.map((ag, idx) => (
                <div key={ag.ageGroupId ?? `none-${idx}`}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    <p className="text-sm font-semibold">{ag.ageGroupName}</p>
                    <span className="text-xs text-muted-foreground">· {ag.total} siswa</span>
                  </div>
                  <ul className="ml-5 space-y-1.5">
                    {ag.levels.map((lvl) => (
                      <li key={lvl.levelId} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                        <span className="font-medium">{lvl.levelName}</span>
                        <span className="text-muted-foreground">·</span>
                        {lvl.weeks.map((w, wIdx) => (
                          <span key={w.week} className="inline-flex items-center gap-1">
                            <Badge variant="outline" className="font-mono text-xs">
                              Minggu {w.week}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              ({w.count} siswa{w.count > 1 ? "" : ""})
                            </span>
                            {wIdx < lvl.weeks.length - 1 ? (
                              <span className="text-muted-foreground">,</span>
                            ) : null}
                          </span>
                        ))}
                        <span className="text-muted-foreground">·</span>
                        <Link
                          href={`/levels/${lvl.levelId}`}
                          className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
                        >
                          Lihat materi
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Siswa & Materi yang Harus Disiapkan</CardTitle>
              <CardDescription>
                {data.students.length} siswa terdaftar. Materi diambil otomatis dari minggu aktif setiap siswa.
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => setAddOpen(true)} disabled={availableStudents.length === 0}>
              <Plus className="h-4 w-4 mr-1" />
              Tambah Siswa
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {data.students.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Belum ada siswa di sesi ini.
            </p>
          ) : (
            <div className="space-y-4">
              {data.students.map((stu) => (
                <StudentPrepCard
                  key={stu.id}
                  student={stu}
                  onRemove={() => setRemovingStudentId(stu.id)}
                  sessionDate={data.session_date}
                  sessionId={sessionId}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <FormModal
        open={editingNotes}
        onOpenChange={(o) => !o && setEditingNotes(false)}
        title="Edit Catatan Sesi"
        onSubmit={onSaveNotes}
        isLoading={updateMut.isPending}
        submitText="Simpan"
      >
        <div className="space-y-1.5">
          <Label htmlFor="notes">Catatan</Label>
          <Textarea
            id="notes"
            value={notesValue}
            onChange={(e) => setNotesValue(e.target.value)}
            rows={4}
            placeholder="Mis. Bawa laptop, prepare proyektor, dll."
          />
        </div>
      </FormModal>

      <ConfirmDialog
        open={deleting}
        onOpenChange={(o) => !o && setDeleting(false)}
        title="Hapus Sesi Mengajar"
        description={`Sesi pada ${format(new Date(data.session_date), "PPP", { locale: idLocale })} akan dihapus. Siswa yang terkait tidak akan terpengaruh.`}
        confirmText="Hapus"
        onConfirm={onDelete}
        isLoading={deleteMut.isPending}
        variant="destructive"
      />

      <ConfirmDialog
        open={!!removingStudentId}
        onOpenChange={(o) => !o && setRemovingStudentId(null)}
        title="Hapus Siswa dari Sesi"
        description="Siswa ini tidak akan muncul di daftar mengajar lagi untuk sesi ini."
        confirmText="Hapus"
        onConfirm={() => removingStudentId && onRemoveStudent(removingStudentId)}
        isLoading={removeStudentMut.isPending}
        variant="destructive"
      />

      <FormModal
        open={addOpen}
        onOpenChange={(o) => !o && setAddOpen(false)}
        title="Tambah Siswa ke Sesi"
        submitText="Tutup"
        onSubmit={() => setAddOpen(false)}
        hideFooter={false}
      >
        {availableStudents.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Semua siswa sudah ditambahkan ke sesi ini.
          </p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {availableStudents.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-2 rounded border">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm truncate">{s.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {s.age_group?.name ?? "-"} · {s.level?.name ?? "Belum di level"}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAddStudent(s.id)}
                  disabled={addStudentMut.isPending}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </FormModal>
    </div>
  );
}

function StudentPrepCard({
  student,
  onRemove,
  sessionDate,
  sessionId,
}: {
  student: StudentSessionDetail;
  onRemove: () => void;
  sessionDate: string;
  sessionId: number;
}) {
  const hasLevel = !!student.level;
  const hasProgress = !!student.progress;
  const materials = student.materials_to_prepare;

  // Attendance: local state. Defaults to "present". Toggling to "absent"
  // disables the mark-progress action. Not persisted server-side yet.
  const [attendance, setAttendance] = useState<"present" | "absent">("present");
  // Optimistic flag set after successful mark so the card shows "Sudah Selesai"
  // immediately, before the teaching-session query refetches.
  const [marked, setMarked] = useState(false);

  const qc = useQueryClient();
  const markMut = useMarkProgress(student.id);

  const nextWeek = student.next_week;
  // marked_in_session = server-side flag: siswa sudah pernah ditandai progress
  // pada tanggal sesi ini. Berlaku permanen (tidak hilang saat refresh).
  const serverMarked = student.marked_in_session;
  // Optimistic flag untuk feedback instan sebelum query refetch.
  const isCompleted = serverMarked || marked;
  const canMark = hasLevel && nextWeek != null && !isCompleted;

  const onMarkComplete = async () => {
    if (!student.level || nextWeek == null) return;
    try {
      await markMut.mutateAsync({
        level_id: student.level.id,
        week: nextWeek,
        completed_at: sessionDate,
        notes: attendance === "present" ? "Hadir di sesi mengajar" : undefined,
      });
      setMarked(true);
      toast.success(
        `Minggu ${nextWeek} ${student.name} ditandai selesai`,
      );
      // Refresh the teaching session so progress bar & next_week update.
      qc.invalidateQueries({ queryKey: ["teaching-sessions", sessionId] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="rounded-lg border p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href={`/students/${student.id}`}
              className="font-semibold hover:underline truncate"
            >
              {student.name}
            </Link>
            {student.age_group ? (
              <Badge variant="outline" className="text-xs">{student.age_group.name}</Badge>
            ) : null}
            {student.status === "inactive" ? <Badge variant="secondary">Inactive</Badge> : null}
          </div>
          {hasLevel ? (
            <p className="text-xs text-muted-foreground mt-1">
              Level: <span className="font-medium">{student.level!.name}</span>
              {student.level!.total_weeks != null ? (
                <> · {student.level!.total_weeks} minggu</>
              ) : null}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground mt-1 italic">Belum ditempatkan di level</p>
          )}
        </div>
        <Button variant="ghost" size="icon" onClick={onRemove} title="Hapus dari sesi" className="shrink-0">
          <UserMinus className="h-4 w-4 text-muted-foreground" />
        </Button>
      </div>

      {hasLevel && hasProgress ? (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              Progres: <span className="font-semibold">{student.progress!.current_week}</span> dari {student.progress!.total_weeks} minggu
            </span>
            <span className="font-semibold">{student.progress!.percentage.toFixed(1)}%</span>
          </div>
          <Progress
            value={Math.min(student.progress!.percentage, 100)}
            className="h-2"
          />
        </div>
      ) : null}

      {hasLevel && nextWeek != null ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-3 rounded-md bg-muted/40 border">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Kehadiran Sesi Ini
            </p>
            <div className="inline-flex rounded-md border bg-background p-0.5" role="radiogroup" aria-label="Kehadiran">
              <button
                type="button"
                role="radio"
                aria-checked={attendance === "present"}
                onClick={() => setAttendance("present")}
                disabled={serverMarked}
                className={
                  "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors " +
                  (attendance === "present"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground") +
                  (serverMarked ? " opacity-60 cursor-not-allowed" : "")
                }
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Hadir
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={attendance === "absent"}
                onClick={() => setAttendance("absent")}
                disabled={serverMarked}
                className={
                  "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors " +
                  (attendance === "absent"
                    ? "bg-destructive text-destructive-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground") +
                  (serverMarked ? " opacity-60 cursor-not-allowed" : "")
                }
              >
                <X className="h-3.5 w-3.5" />
                Tidak Hadir
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {serverMarked ? (
              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100">
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                Sudah ditandai di sesi ini
              </Badge>
            ) : marked ? (
              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100">
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
 Minggu {nextWeek} Selesai
              </Badge>
            ) : attendance === "absent" ? (
              <Badge variant="secondary">
                <X className="h-3.5 w-3.5 mr-1" />
 Tidak Hadir
              </Badge>
            ) : canMark ? (
              <Button
                size="sm"
                onClick={onMarkComplete}
                disabled={markMut.isPending}
              >
                {markMut.isPending ? (
                  <>Menyimpan...</>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                    Tandai Minggu {nextWeek} Selesai
                  </>
                )}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      <Separator />

      {hasLevel ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Materi Minggu {student.session_week ?? student.next_week}
            </p>
            <span className="text-xs text-muted-foreground">
              {serverMarked ? "· telah digunakan dalam sesi ini" : "· akan digunakan dalam sesi ini"}
            </span>
          </div>
          {materials.length === 0 ? (
            <div className="flex items-start gap-2 p-3 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p>
                Belum ada materi di-upload untuk <strong>Minggu {student.session_week ?? student.next_week}</strong> di level ini.{" "}
                <Link href={`/levels/${student.level!.id}`} className="underline font-medium">
                  Upload materi
                </Link>
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {materials.map((m, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-md bg-amber-50 border border-amber-200">
                  {m.file_type === "png" && m.file_url ? (
                    <img src={m.file_url} alt={m.title} className="h-10 w-10 rounded object-cover border" />
                  ) : (
                    <div className="h-10 w-10 rounded border bg-amber-100 flex items-center justify-center">
                      <FileText className="h-5 w-5 text-amber-700" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{m.title}</p>
                    <p className="text-xs text-amber-800">
                      Minggu {m.week} · {m.file_type?.toUpperCase()}{m.file_name ? ` · ${m.file_name}` : ""}
                    </p>
                    {m.description ? (
                      <p className="text-xs text-amber-700 mt-1 line-clamp-2">{m.description}</p>
                    ) : null}
                  </div>
                  {m.file_url ? (
                    <Button asChild size="sm" variant="outline">
                      <a href={m.file_url} target="_blank" rel="noopener">
                        <Download className="h-4 w-4 mr-1" />
                        Buka
                      </a>
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground italic">
          Siswa belum ditempatkan di level, tidak ada materi untuk disiapkan.
        </p>
      )}
    </div>
  );
}
