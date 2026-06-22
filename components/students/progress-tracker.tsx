"use client";

import { useState, useMemo } from "react";
import { Check, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { StudentProgress } from "@/types/api";

interface ProgressTrackerProps {
  progress: StudentProgress;
  onMark: (week: number, completedAt: string, notes: string) => void;
  onUnmark: (week: number) => void;
  isMarking?: boolean;
  isUnmarking?: boolean;
}

export function ProgressTracker({
  progress,
  onMark,
  onUnmark,
  isMarking = false,
  isUnmarking = false,
}: ProgressTrackerProps) {
  const [openWeek, setOpenWeek] = useState<number | null>(null);
  const [completedAt, setCompletedAt] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [notes, setNotes] = useState<string>("");

  const totalWeeks = progress.current_level?.total_weeks ?? 0;
  const startWeek = progress.current_level?.start_week ?? 1;
  const toAbs = (w: number) => startWeek + w - 1;
  const completedSet = new Set(progress.completed_weeks);
  const completedHistoryMap = new Map<number, { completed_at: string; notes: string | null }>();
  progress.history.forEach((h) => {
    completedHistoryMap.set(h.week, { completed_at: h.completed_at, notes: h.notes });
  });

  // Tampilkan minggu 1..totalWeeks (kurikulum) + minggu tambahan yang sudah ditandai
  // melampaui total_weeks. Jika minggu terbesar sudah ditandai, tambahkan 1 slot kosong
  // lagi di bawahnya agar admin bisa langsung menandai minggu berikutnya.
  const weekList = useMemo(() => {
    const set = new Set<number>();
    for (let w = 1; w <= totalWeeks; w++) set.add(w);
    progress.completed_weeks.forEach((w) => set.add(w));
    const sorted = Array.from(set).sort((a, b) => a - b);
    const last = sorted[sorted.length - 1];
    if (last !== undefined && completedSet.has(last)) {
      sorted.push(last + 1);
    }
    return sorted;
  }, [totalWeeks, progress.completed_weeks, completedSet]);

  // Denominator untuk caption & progress bar = minggu terbesar yang sedang ditampilkan
  const maxVisibleWeek = weekList[weekList.length - 1] ?? 0;
  const progressValue = maxVisibleWeek > 0
    ? Math.min((progress.completed_weeks.length / maxVisibleWeek) * 100, 100)
    : 0;

  const handleClick = (week: number) => {
    if (isMarking || isUnmarking) return;
    if (completedSet.has(week)) {
      onUnmark(week);
    } else {
      setCompletedAt(format(new Date(), "yyyy-MM-dd"));
      setNotes("");
      setOpenWeek(week);
    }
  };

  const handleConfirm = () => {
    if (openWeek == null) return;
    onMark(openWeek, completedAt, notes);
    setOpenWeek(null);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">
            Progress: {progress.completed_weeks.length} / {maxVisibleWeek || "?"} minggu
          </span>
          <span className="font-semibold">
            {progressValue.toFixed(1)}%
          </span>
        </div>
        <Progress value={progressValue} />
      </div>

      {weekList.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {weekList.map((week) => {
            const done = completedSet.has(week);
            const info = completedHistoryMap.get(week);
            const title = info
              ? `Selesai ${format(new Date(info.completed_at), "PPP", { locale: idLocale })}`
              : "Belum selesai";
            return (
              <button
                key={week}
                type="button"
                onClick={() => handleClick(week)}
                disabled={isMarking || isUnmarking}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 rounded-md border p-3 text-sm font-medium transition-colors hover:bg-accent",
                  done
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                    : "border-input",
                  (isMarking || isUnmarking) && "opacity-50 cursor-not-allowed"
                )}
                title={title}
              >
                {done ? <Check className="h-4 w-4" /> : null}
                <span>Minggu {toAbs(week)}</span>
                {info?.notes ? (
                  <span className="text-[10px] text-muted-foreground line-clamp-1 w-full text-center">
                    {info.notes}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Siswa belum ditempatkan di level manapun.</p>
      )}

      <Dialog open={openWeek != null} onOpenChange={(o) => !o && setOpenWeek(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tandai Minggu {openWeek != null ? toAbs(openWeek) : ""} Selesai</DialogTitle>
            <DialogDescription>Catat tanggal dan catatan (opsional).</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="completedAt">Tanggal Selesai</Label>
              <Input
                id="completedAt"
                type="date"
                value={completedAt}
                onChange={(e) => setCompletedAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Catatan (opsional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mis. PR dikumpulkan tepat waktu"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenWeek(null)}>
              Batal
            </Button>
            <Button onClick={handleConfirm} disabled={isMarking}>
              {isMarking ? <Loader2 className="h-4 w-4 animate-spin" /> : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
