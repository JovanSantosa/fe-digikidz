"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Pencil, Trash2, Eye, UserPlus } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStudents, useDeleteStudent, type StudentFilters } from "@/hooks/use-students";
import { useAgeGroups } from "@/hooks/use-age-groups";
import { useLevelsByAgeGroup } from "@/hooks/use-levels";
import { getErrorMessage } from "@/lib/api";
import type { Student } from "@/types/api";

export default function StudentsPage() {
  const router = useRouter();
  const [filters, setFilters] = useState<StudentFilters>({ per_page: 50 });
  const [deleting, setDeleting] = useState<Student | null>(null);
  const deleteMut = useDeleteStudent();

  const { data: students, isLoading } = useStudents(filters);
  const { data: ageGroups } = useAgeGroups();
  const { data: levels } = useLevelsByAgeGroup(filters.age_group_id ?? null);

  const studentColumns: DataTableColumn<Student>[] = useMemo(
    () => [
      { key: "name", header: "Nama", render: (s) => <span className="font-medium">{s.name}</span> },
      {
        key: "ag",
        header: "Age Group",
        render: (s) => s.age_group?.name ?? "-",
      },
      { key: "lv", header: "Level", render: (s) => s.level?.name ?? "-" },
      {
        key: "progress",
        header: "Progress",
        render: (s) => {
          if (!s.level_id) return <span className="text-muted-foreground text-sm">-</span>;
          // We don't fetch per-row progress here, just show status-based hint
          return <span className="text-sm text-muted-foreground">Lihat detail</span>;
        },
      },
      {
        key: "status",
        header: "Status",
        render: (s) => (
          <Badge variant={s.status === "active" ? "success" : "secondary"}>
            {s.status === "active" ? "Aktif" : "Tidak Aktif"}
          </Badge>
        ),
      },
      {
        key: "actions",
        header: "Aksi",
        className: "text-right",
        render: (s) => (
          <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/students/${s.id}`);
              }}
              title="Lihat"
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/students/${s.id}/edit`);
              }}
              title="Edit"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                setDeleting(s);
              }}
              title="Hapus"
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ),
      },
    ],
    [router]
  );

  const onDelete = async () => {
    if (!deleting) return;
    try {
      await deleteMut.mutateAsync(deleting.id);
      toast.success("Siswa dihapus");
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Daftar Siswa</h1>
          <p className="text-sm text-muted-foreground">Kelola data siswa</p>
        </div>
        <Button asChild>
          <Link href="/students/new">
            <UserPlus className="h-4 w-4" />
            Tambah Anak Baru
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filter</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari nama..."
              className="pl-8"
              value={filters.search ?? ""}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value || undefined }))}
            />
          </div>
          <Select
            value={filters.age_group_id ? String(filters.age_group_id) : "all"}
            onValueChange={(v) =>
              setFilters((f) => ({
                ...f,
                age_group_id: v === "all" ? undefined : Number(v),
                level_id: undefined,
              }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Age Group" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Age Group</SelectItem>
              {ageGroups?.map((ag) => (
                <SelectItem key={ag.id} value={String(ag.id)}>
                  {ag.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={filters.level_id ? String(filters.level_id) : "all"}
            onValueChange={(v) =>
              setFilters((f) => ({ ...f, level_id: v === "all" ? undefined : Number(v) }))
            }
            disabled={!filters.age_group_id}
          >
            <SelectTrigger>
              <SelectValue placeholder="Level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Level</SelectItem>
              {levels?.map((lv) => (
                <SelectItem key={lv.id} value={String(lv.id)}>
                  {lv.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={filters.status ?? "all"}
            onValueChange={(v) =>
              setFilters((f) => ({
                ...f,
                status: v === "all" ? undefined : (v as "active" | "inactive"),
              }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="active">Aktif</SelectItem>
              <SelectItem value="inactive">Tidak Aktif</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {students?.total != null ? `${students.total} siswa` : "Daftar Siswa"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <DataTable
              columns={studentColumns}
              data={students?.data ?? []}
              rowKey={(s) => s.id}
              onRowClick={(s) => router.push(`/students/${s.id}`)}
              emptyMessage="Belum ada siswa. Tambahkan siswa baru untuk mulai."
            />
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus Siswa"
        description={`Yakin ingin menghapus data siswa "${deleting?.name}"?`}
        confirmText="Hapus"
        onConfirm={onDelete}
        isLoading={deleteMut.isPending}
      />
    </div>
  );
}
