"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar as CalendarIcon, Search, Check, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  useCreateTeachingSession,
} from "@/hooks/use-teaching-sessions";
import { useStudents, type StudentFilters } from "@/hooks/use-students";
import { getErrorMessage } from "@/lib/api";
import type { Student } from "@/types/api";

export default function NewMengajarPage() {
  const router = useRouter();
  const [sessionDate, setSessionDate] = useState<string>(format(new Date(Date.now() + 86400000), "yyyy-MM-dd"));
  const [title, setTitle] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [filters, setFilters] = useState<StudentFilters>({ per_page: 100 });

  const createMut = useCreateTeachingSession();
  const { data: studentsData, isLoading } = useStudents(filters);

  const students = studentsData?.data ?? [];

  const grouped = useMemo(() => {
    const map = new Map<string, Student[]>();
    for (const s of students) {
      const key = s.age_group?.name ?? "Tanpa Age Group";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [students]);

  const toggle = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = (group: Student[]) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const allSelected = group.every((s) => next.has(s.id));
      if (allSelected) group.forEach((s) => next.delete(s.id));
      else group.forEach((s) => next.add(s.id));
      return next;
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.size === 0) {
      toast.error("Pilih minimal satu siswa");
      return;
    }
    try {
      const result = await createMut.mutateAsync({
        session_date: sessionDate,
        title: title || null,
        notes: notes || null,
        student_ids: Array.from(selectedIds),
      });
      toast.success("Sesi mengajar berhasil dibuat");
      router.push(`/mengajar/${result.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/mengajar">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Kembali
        </Link>
      </Button>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Buat Sesi Mengajar</h1>
        <p className="text-muted-foreground">Tentukan tanggal dan pilih siswa yang akan diajar</p>
      </div>

      <form onSubmit={submit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Detail Sesi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Tanggal Mengajar *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      type="button"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !sessionDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {sessionDate ? (
                        format(new Date(sessionDate), "PPP", { locale: idLocale })
                      ) : (
                        <span>Pilih tanggal mengajar</span>
                      )}
                      <ChevronDown className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={sessionDate ? new Date(sessionDate) : undefined}
                      onSelect={(d) => {
                        if (d) setSessionDate(format(d, "yyyy-MM-dd"));
                      }}
                      disabled={(d) => d < new Date(new Date().toDateString())}
                      autoFocus
                    />
                  </PopoverContent>
                </Popover>
                <p className="text-xs text-muted-foreground">
                  Hanya tanggal hari ini & setelahnya yang bisa dipilih
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="title">Judul (opsional)</Label>
                <Input
                  id="title"
                  placeholder="Contoh: Kelas Coding Sabtu"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Catatan (opsional)</Label>
              <Textarea
                id="notes"
                placeholder="Mis. Bawa laptop, prepare proyektor, dll."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Pilih Siswa *</CardTitle>
                <CardDescription>
                  {selectedIds.size > 0
                    ? `${selectedIds.size} siswa dipilih`
                    : "Centang siswa yang akan diajar pada tanggal ini"}
                </CardDescription>
              </div>
              {selectedIds.size > 0 ? (
                <Badge variant="default">{selectedIds.size} dipilih</Badge>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Cari nama siswa..."
                value={filters.search ?? ""}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                className="pl-9"
              />
            </div>

            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : grouped.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Tidak ada siswa. Tambahkan siswa terlebih dahulu di halaman Siswa.
              </p>
            ) : (
              <div className="space-y-4">
                {grouped.map(([groupName, list]) => {
                  const allChecked = list.every((s) => selectedIds.has(s.id));
                  return (
                    <div key={groupName} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">{groupName}</p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleAll(list)}
                        >
                          {allChecked ? "Hapus semua" : "Pilih semua"}
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {list.map((s) => {
                          const checked = selectedIds.has(s.id);
                          return (
                            <label
                              key={s.id}
                              className={`flex items-center gap-3 p-3 rounded-md border cursor-pointer transition-colors ${
                                checked ? "border-primary bg-primary/5" : "hover:bg-accent"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggle(s.id)}
                                className="h-4 w-4 rounded border-gray-300"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">{s.name}</p>
                                <p className="text-xs text-muted-foreground truncate">
                                  {s.level?.name ?? "Belum di level"}
                                </p>
                              </div>
                              {checked ? <Check className="h-4 w-4 text-primary" /> : null}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button asChild variant="outline" type="button">
            <Link href="/mengajar">Batal</Link>
          </Button>
          <Button type="submit" disabled={createMut.isPending || selectedIds.size === 0}>
            {createMut.isPending ? "Membuat..." : `Buat Sesi (${selectedIds.size} siswa)`}
          </Button>
        </div>
      </form>
    </div>
  );
}
