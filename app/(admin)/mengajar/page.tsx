"use client";

import Link from "next/link";
import { Calendar, Plus, Eye, Trash2, Users, ArrowRight } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  useTeachingSessions,
  useDeleteTeachingSession,
} from "@/hooks/use-teaching-sessions";
import { getErrorMessage } from "@/lib/api";
import type { TeachingSessionListItem } from "@/types/api";

export default function MengajarPage() {
  const { data, isLoading } = useTeachingSessions({ per_page: 50 });
  const deleteMut = useDeleteTeachingSession();
  const [deleting, setDeleting] = useState<TeachingSessionListItem | null>(null);

  const onDelete = async () => {
    if (!deleting) return;
    try {
      await deleteMut.mutateAsync(deleting.id);
      toast.success("Sesi mengajar dihapus");
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const isToday = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  };

  const isPast = (dateStr: string) => new Date(dateStr) < new Date(new Date().toDateString());

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mengajar</h1>
          <p className="text-muted-foreground">Sesi mengajar, siswa yang akan diajar, dan materi yang perlu disiapkan</p>
        </div>
        <Button asChild>
          <Link href="/mengajar/new">
            <Plus className="h-4 w-4 mr-2" />
            Buat Sesi Mengajar
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-6 w-3/4 mb-3" />
                <Skeleton className="h-4 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : data && data.data.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map((s) => {
            const today = isToday(s.session_date);
            const past = isPast(s.session_date);
            return (
              <Card key={s.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        {format(new Date(s.session_date), "PPP", { locale: idLocale })}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {s.title || "Sesi mengajar"}
                      </CardDescription>
                    </div>
                    {today ? <Badge>Hari ini</Badge> : past ? <Badge variant="secondary">Sudah lewat</Badge> : <Badge variant="outline">Akan datang</Badge>}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="h-4 w-4" />
                    <span>{s.students_count} siswa</span>
                  </div>
                  {s.notes ? (
                    <p className="text-xs text-muted-foreground line-clamp-2">{s.notes}</p>
                  ) : null}
                  <div className="flex gap-1 pt-2">
                    <Button asChild size="sm" className="flex-1">
                      <Link href={`/mengajar/${s.id}`}>
                        <Eye className="h-4 w-4 mr-1" />
                        Lihat
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleting(s)}
                      title="Hapus"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <Calendar className="h-10 w-10 mx-auto mb-3 opacity-50" />
            <p className="font-medium">Belum ada sesi mengajar.</p>
            <p className="text-sm mt-1">Buat sesi untuk mulai merencanakan pelajaran.</p>
            <Button asChild className="mt-4">
              <Link href="/mengajar/new">
                <Plus className="h-4 w-4 mr-2" />
                Buat Sesi Pertama
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus Sesi Mengajar"
        description={`Sesi "${deleting?.title || deleting?.session_date}" akan dihapus. Siswa yang terkait tidak akan terpengaruh.`}
        confirmText="Hapus"
        onConfirm={onDelete}
        isLoading={deleteMut.isPending}
        variant="destructive"
      />
    </div>
  );
}
