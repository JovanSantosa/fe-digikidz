"use client";

import { useState, useMemo, useRef } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Plus,
  Search,
  Trash2,
  Download,
  Pencil,
  Upload,
  BookOpen,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { FormModal } from "@/components/ui/form-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { FileTypeBadge } from "@/components/ui/file-type-badge";
import { formatFileSize, validateFile } from "@/components/ui/file-upload-input";
import { FileUploadMultiInput } from "@/components/ui/file-upload-multi-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  useAllMaterials,
  useCreateMaterial,
  useDeleteMaterial,
  getMaterialDownloadUrl,
  type MaterialFormValues,
} from "@/hooks/use-materials";
import { useAgeGroups } from "@/hooks/use-age-groups";
import { useLevelsByAgeGroup } from "@/hooks/use-levels";
import { getErrorMessage } from "@/lib/api";
import type { Material, MaterialFilters } from "@/types/api";

const formSchema = z.object({
  age_group_id: z.string().min(1, "Pilih Age Group"),
  level_id: z.string().min(1, "Pilih Level"),
  week: z.string().min(1, "Week minimal 1"),
  title: z.string().min(1, "Judul wajib diisi").max(150),
  description: z.string().optional().nullable(),
});
type FormValues = z.infer<typeof formSchema>;

export default function MaterialsPage() {
  const [filters, setFilters] = useState<MaterialFilters>({ per_page: 50 });
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<Material | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState(0);
  const formRef = useRef<HTMLFormElement | null>(null);

  const { data, isLoading } = useAllMaterials(filters);
  const { data: ageGroups } = useAgeGroups();
  const createMut = useCreateMaterial();
  const deleteMut = useDeleteMaterial();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      age_group_id: "",
      level_id: "",
      week: "1",
      title: "",
      description: "",
    },
  });

  const watchAgeGroupId = form.watch("age_group_id");
  const numericAgeGroupId = watchAgeGroupId ? Number(watchAgeGroupId) : null;
  const { data: levels, isLoading: levelsLoading } = useLevelsByAgeGroup(numericAgeGroupId);

  const openCreate = () => {
    form.reset({ age_group_id: "", level_id: "", week: "1", title: "", description: "" });
    setFiles([]);
    setProgress(0);
    setModalOpen(true);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (files.length === 0) {
      form.setError("title", { type: "manual", message: "Pilih minimal satu file" });
      toast.error("Pilih minimal satu file materi");
      return;
    }
    for (const f of files) {
      const fileError = validateFile(f);
      if (fileError) { toast.error(fileError); return; }
    }
    try {
      await createMut.mutateAsync({
        values: {
          level_id: Number(values.level_id),
          week: Number(values.week),
          title: values.title,
          description: values.description || null,
          files,
        },
        onUploadProgress: (e) => {
          if (e.total) setProgress(Math.round((e.loaded * 100) / e.total));
        },
      });
      toast.success("Materi berhasil diupload");
      setModalOpen(false);
      setFiles([]);
      setProgress(0);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  });

  const onDelete = async () => {
    if (!deleting) return;
    try {
      await deleteMut.mutateAsync(deleting.id);
      toast.success("Materi dihapus");
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns: DataTableColumn<Material>[] = useMemo(
    () => [
      {
        key: "week",
        header: "Week",
        render: (m) => <span className="font-medium">Week {m.week}</span>,
      },
      {
        key: "title",
        header: "Judul",
        render: (m) => (
          <div className="max-w-[280px]">
            <div className="font-medium truncate">{m.title}</div>
            {m.description ? (
              <div className="text-xs text-muted-foreground truncate">{m.description}</div>
            ) : null}
          </div>
        ),
      },
      {
        key: "level",
        header: "Level / Age Group",
        render: (m) =>
          m.level ? (
            <div className="text-sm">
              <div className="font-medium">{m.level.name}</div>
              <div className="text-xs text-muted-foreground">
                {m.level.age_group?.name ?? "-"}
              </div>
            </div>
          ) : (
            <span className="text-muted-foreground text-sm">-</span>
          ),
      },
      {
        key: "type",
        header: "Tipe",
        render: (m) =>
          m.file_type ? <FileTypeBadge type={m.file_type} /> : <span className="text-muted-foreground text-sm">-</span>,
      },
      {
        key: "size",
        header: "Ukuran",
        render: (m) =>
          m.file_size ? (
            <span className="text-sm">{formatFileSize(m.file_size)}</span>
          ) : (
            <span className="text-muted-foreground text-sm">-</span>
          ),
      },
      {
        key: "actions",
        header: "Aksi",
        className: "text-right",
        render: (m) => (
          <div className="flex justify-end gap-1">
            {m.file_url ? (
              <Button asChild variant="ghost" size="icon" title="Download">
                <a href={getMaterialDownloadUrl(m.id)} target="_blank" rel="noopener">
                  <Download className="h-4 w-4" />
                </a>
              </Button>
            ) : null}
            {m.level ? (
              <Button asChild variant="ghost" size="icon" title="Lihat di Level">
                <Link href={`/levels/${m.level.id}`}>
                  <Pencil className="h-4 w-4" />
                </Link>
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              title="Hapus"
              onClick={() => setDeleting(m)}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ),
      },
    ],
    [deleteMut]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Daftar Materi</h1>
          <p className="text-muted-foreground">Semua materi dari semua level</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Tambah Materi
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filter</CardTitle>
          <CardDescription>Saring materi berdasarkan Age Group, Level, atau judul</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Cari judul / deskripsi..."
                value={filters.search ?? ""}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))
                }
                className="pl-9"
              />
            </div>
            <Select
              value={filters.age_group_id ? String(filters.age_group_id) : "all"}
              onValueChange={(v) =>
                setFilters((f) => ({
                  ...f,
                  age_group_id: v === "all" ? undefined : Number(v),
                  level_id: undefined,
                  page: 1,
                }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Semua Age Group" />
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
                setFilters((f) => ({
                  ...f,
                  level_id: v === "all" ? undefined : Number(v),
                  page: 1,
                }))
              }
              disabled={!filters.age_group_id}
            >
              <SelectTrigger>
                <SelectValue placeholder="Semua Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Level</SelectItem>
                {ageGroups
                  ?.find((ag) => ag.id === filters.age_group_id)
                  ?.levels_count
                  ? null
                  : null}
                {/* Levels will be loaded via API via useLevelsByAgeGroup, but to keep simple, we just show "all" */}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : data && data.data.length > 0 ? (
            <DataTable columns={columns} data={data.data} rowKey={(m) => m.id} />
          ) : (
            <div className="p-12 text-center text-muted-foreground">
              <BookOpen className="h-10 w-10 mx-auto mb-2 opacity-50" />
              <p>Belum ada materi.</p>
              <Button onClick={openCreate} className="mt-3" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Tambah Materi Pertama
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {data && data.last_page > 1 ? (
        <div className="text-xs text-muted-foreground text-center">
          Halaman {data.current_page} dari {data.last_page} ({data.total} total)
        </div>
      ) : null}

      {/* Create Material Modal */}
      <FormModal
        open={modalOpen}
        onOpenChange={(o) => {
          if (!o) {
            setFiles([]);
            setProgress(0);
          }
          setModalOpen(o);
        }}
        title="Tambah Materi Baru"
        description="Upload file PDF, PNG, atau PPTX ke level tertentu"
        onSubmit={onSubmit}
        submitText="Upload"
        isLoading={createMut.isPending}
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Age Group</Label>
            <Select
              value={form.watch("age_group_id")}
              onValueChange={(v) => {
                form.setValue("age_group_id", v);
                form.setValue("level_id", "");
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Pilih Age Group" />
              </SelectTrigger>
              <SelectContent>
                {ageGroups?.map((ag) => (
                  <SelectItem key={ag.id} value={String(ag.id)}>
                    {ag.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.age_group_id ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.age_group_id.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label>Level</Label>
            <Select
              value={form.watch("level_id")}
              onValueChange={(v) => form.setValue("level_id", v)}
              disabled={!watchAgeGroupId || levelsLoading}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    !watchAgeGroupId
                      ? "Pilih Age Group dulu"
                      : levelsLoading
                      ? "Memuat..."
                      : "Pilih Level"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {levels?.map((lv) => (
                  <SelectItem key={lv.id} value={String(lv.id)}>
                    {lv.name} {lv.total_weeks ? `(${lv.total_weeks} week)` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.level_id ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.level_id.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5 col-span-1">
              <Label htmlFor="week">Week</Label>
              <Input
                id="week"
                type="number"
                min={1}
                {...form.register("week")}
              />
              {form.formState.errors.week ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.week.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5 col-span-2">
              <Label htmlFor="title">Judul</Label>
              <Input
                id="title"
                placeholder="Contoh: Pengenalan Antarmuka Scratch"
                {...form.register("title")}
              />
              {form.formState.errors.title ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.title.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Deskripsi (opsional)</Label>
            <Textarea
              id="description"
              placeholder="Ringkasan materi..."
              {...form.register("description")}
            />
          </div>

          <div className="space-y-1.5">
            <Label>File Materi</Label>
            <FileUploadMultiInput value={files} onChange={setFiles} />
          </div>
        </div>
      </FormModal>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus Materi"
        description={`Yakin ingin menghapus "${deleting?.title}"? File juga akan dihapus dari storage.`}
        confirmText="Hapus"
        onConfirm={onDelete}
        isLoading={deleteMut.isPending}
        variant="destructive"
      />
    </div>
  );
}
