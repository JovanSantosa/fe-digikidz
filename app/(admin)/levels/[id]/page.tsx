"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Plus,
  BookOpen,
  ExternalLink,
  Trash2,
  Pencil,
  X,
  Download,
  FileText,
  Image as ImageIcon,
  Presentation,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { FormModal } from "@/components/ui/form-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { FileTypeBadge } from "@/components/ui/file-type-badge";
import { Badge } from "@/components/ui/badge";
import { formatFileSize } from "@/components/ui/file-upload-input";
import { FileUploadMultiInput } from "@/components/ui/file-upload-multi-input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useLevel } from "@/hooks/use-levels";
import {
  useCreateMaterial,
  useDeleteMaterial,
  useDeleteMaterialFile,
  useUpdateMaterial,
  getMaterialDownloadUrl,
} from "@/hooks/use-materials";
import { getErrorMessage } from "@/lib/api";
import type { Material } from "@/types/api";

const formSchema = z.object({
  week: z.number().int().min(1, "Week minimal 1"),
  title: z.string().min(1, "Judul wajib diisi").max(150),
  description: z.string().optional().nullable(),
});

type FormValues = z.infer<typeof formSchema>;

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function LevelDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const levelId = Number(id);
  const { data, isLoading } = useLevel(levelId);
  const createMut = useCreateMaterial(levelId);
  const updateMut = useUpdateMaterial(levelId);
  const deleteMut = useDeleteMaterial(levelId);
  const deleteFileMut = useDeleteMaterialFile(levelId);

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Material | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [deleting, setDeleting] = useState<Material | null>(null);
  // Track week mana yang expanded di "Tinjauan per Week". Default: semua collapsed
  // (klik header week atau "Buka Semua" untuk membuka pratinjau inline).
  const [expandedWeeks, setExpandedWeeks] = useState<Set<number>>(() => new Set());

  // Group materials by week (di-memo untuk performance)
  const materialsByWeek = (() => {
    const map = new Map<number, Material[]>();
    for (const m of data?.materials ?? []) {
      if (!map.has(m.week)) map.set(m.week, []);
      map.get(m.week)!.push(m);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a - b);
  })();

  const toggleWeek = (w: number) => {
    setExpandedWeeks((prev) => {
      const next = new Set(prev);
      if (next.has(w)) next.delete(w); else next.add(w);
      return next;
    });
  };
  const expandAll = () => setExpandedWeeks(new Set(materialsByWeek.map(([w]) => w)));
  const collapseAll = () => setExpandedWeeks(new Set());
  const [progress, setProgress] = useState(0);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { week: 1, title: "", description: "" },
  });

  const openCreate = () => {
    setEditing(null);
    setFiles([]);
    setProgress(0);
    form.reset({ week: (data?.materials?.length ?? 0) + 1, title: "", description: "" });
    setModal(true);
  };

  const openEdit = (m: Material) => {
    setEditing(m);
    setFiles([]);
    setProgress(0);
    form.reset({ week: m.week, title: m.title, description: m.description ?? "" });
    setModal(true);
  };

  const onSubmit = async (values: FormValues) => {
    if (!editing && files.length === 0) {
      form.setError("title", { message: "File wajib diisi untuk materi baru" });
      return;
    }
    try {
      if (editing) {
        await updateMut.mutateAsync({
          id: editing.id,
          values: {
            level_id: levelId,
            week: values.week,
            title: values.title,
            description: values.description ?? null,
            files: files,
          },
        });
        toast.success("Materi diperbarui");
      } else {
        await createMut.mutateAsync({
          values: {
            level_id: levelId,
            week: values.week,
            title: values.title,
            description: values.description ?? null,
            files: files,
          },
          onUploadProgress: (e) => {
            if (e.total) {
              setProgress(Math.round((e.loaded / e.total) * 100));
            }
          },
        });
        toast.success("Materi diupload");
      }
      setModal(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onDeleteFile = async (fileId: number) => {
    try {
      await deleteFileMut.mutateAsync(fileId);
      toast.success("File dihapus");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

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
        <p className="text-muted-foreground">Level tidak ditemukan.</p>
        <Button asChild className="mt-4">
          <Link href="/age-groups">Kembali</Link>
        </Button>
      </div>
    );
  }

  const materialColumns: DataTableColumn<Material>[] = [
    {
      key: "week",
      header: "Week",
      render: (m) => <span className="font-medium">Minggu {m.week}</span>,
    },
    {
      key: "title",
      header: "Judul & File",
      render: (m) => (
        <div className="space-y-1">
          <p className="font-medium">{m.title}</p>
          {m.description ? (
            <p className="text-xs text-muted-foreground line-clamp-1">{m.description}</p>
          ) : null}
          {m.files && m.files.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {m.files.map((f, idx) => (
                <div
                  key={`${f.id ?? "legacy"}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-muted/50 border text-xs"
                >
                  {f.file_type === "png" && f.file_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={f.file_url} alt={f.file_name ?? ""} className="h-5 w-5 rounded object-cover" />
                  ) : (
                    <FileText className="h-3 w-3 text-muted-foreground" />
                  )}
                  <span className="font-medium">{f.file_name ?? "(tanpa nama)"}</span>
                  <span className="text-muted-foreground">-</span>
                  <span className="text-muted-foreground">{f.file_size_formatted}</span>
                  {f.file_url ? (
                    <a
                      href={f.file_url}
                      target="_blank"
                      rel="noopener"
                      className="text-primary hover:underline ml-1"
                      title="Buka file"
                    >
                      Buka
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ),
    },
    { key: "type", header: "Tipe", render: (m) => <FileTypeBadge type={m.file_type ?? "pdf"} /> },
    { key: "size", header: "File", render: (m) => <Badge variant="secondary">{m.files_count ?? 0} file</Badge> },
    {
      key: "actions",
      header: "Aksi",
      className: "text-right",
      render: (m) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            asChild
            title="Download"
          >
            <a href={getMaterialDownloadUrl(m.id)} target="_blank" rel="noreferrer">
              <Download className="h-4 w-4" />
            </a>
          </Button>
          <Button variant="ghost" size="icon" onClick={() => openEdit(m)} title="Edit">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleting(m)} title="Hapus">
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={`/age-groups/${data.age_group_id}`}>
          <ArrowLeft className="h-4 w-4" />
          Kembali ke {data.age_group.name}
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <p className="text-sm text-muted-foreground">
            <Link href={`/age-groups/${data.age_group_id}`} className="hover:underline">
              {data.age_group.name}
            </Link>
            <span className="mx-2">/</span>
            <span>{data.name}</span>
          </p>
          <CardTitle className="text-xl">Level {data.order} - {data.name}</CardTitle>
          {data.description ? (
            <p className="text-sm text-muted-foreground mt-2">{data.description}</p>
          ) : null}
          <p className="text-xs text-muted-foreground mt-2">
            Total minggu: {data.total_weeks ?? "-"} | Siswa: {data.students_count}
          </p>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Tabel Materi (Ringkas)</CardTitle>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Materi
          </Button>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={materialColumns}
            data={data.materials ?? []}
            rowKey={(r) => r.id}
            emptyMessage="Belum ada materi. Tambah materi untuk minggu pertama."
          />
        </CardContent>
      </Card>

      {materialsByWeek.length > 0 ? (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle>Tinjauan per Week</CardTitle>
              <CardDescription>
                Klik untuk membuka pratinjau inline (gambar, PDF, teks). File PPTX hanya dapat diunduh.
              </CardDescription>
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={expandAll}
                disabled={expandedWeeks.size === materialsByWeek.length}
              >
                <ChevronDown className="h-4 w-4 mr-1" />
                Buka Semua
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={collapseAll}
                disabled={expandedWeeks.size === 0}
              >
                <ChevronUp className="h-4 w-4 mr-1" />
                Tutup Semua
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {materialsByWeek.map(([week, mats]) => {
              const expanded = expandedWeeks.has(week);
              const totalFiles = mats.reduce(
                (acc, m) => acc + (m.files_count ?? (m.files?.length ?? 0)),
                0,
              );
              return (
                <div key={week} className="rounded-md border">
                  <button
                    type="button"
                    onClick={() => toggleWeek(week)}
                    className="w-full flex items-center justify-between gap-3 p-3 hover:bg-muted/40 transition-colors text-left"
                    aria-expanded={expanded}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-7 w-7 rounded bg-primary/10 text-primary flex items-center justify-center font-mono text-sm shrink-0">
                        {week}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">
                          Minggu {week}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {mats.length} materi · {totalFiles} file
                        </p>
                      </div>
                    </div>
                    {expanded ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                    )}
                  </button>
                  {expanded ? (
                    <div className="border-t p-3 space-y-3 bg-muted/10">
                      {mats.map((m) => (
                        <MaterialDetailCard
                          key={m.id}
                          material={m}
                          onEdit={() => openEdit(m)}
                          onDelete={() => setDeleting(m)}
                          onDeleteFile={onDeleteFile}
                          deletingFile={deleteFileMut.isPending}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Anak di Level Ini ({data.students?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {data.students && data.students.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {data.students.map((s) => (
                <Link
                  key={s.id}
                  href={`/students/${s.id}`}
                  className="rounded-md border p-3 hover:bg-accent transition-colors"
                >
                  <p className="font-medium">{s.name}</p>
                  <p className="text-xs text-muted-foreground">{s.status === "active" ? "Aktif" : "Tidak aktif"}</p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Belum ada siswa di level ini.</p>
          )}
        </CardContent>
      </Card>

      <FormModal
        open={modal}
        onOpenChange={setModal}
        title={editing ? "Edit Materi" : "Tambah Materi"}
        onSubmit={form.handleSubmit(onSubmit)}
        isLoading={createMut.isPending || updateMut.isPending}
        submitText={editing ? "Simpan" : "Upload"}
      >
        <Form {...form}>
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="week"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Week (1-{data?.total_weeks ?? "?"})
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={data?.total_weeks ?? undefined}
                      value={field.value}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div />
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel>Judul</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel>Deskripsi (opsional)</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} value={field.value ?? ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="col-span-2">
              <FormLabel>File {editing ? "(opsional, kosongkan jika tidak diubah)" : ""}</FormLabel>
              <div className="mt-2">
                <FileUploadMultiInput value={files} onChange={setFiles} />
              </div>
            </div>
          </div>
        </Form>
      </FormModal>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus Materi"
        description={`Yakin ingin menghapus materi "${deleting?.title}"?`}
        confirmText="Hapus"
        onConfirm={onDelete}
        isLoading={deleteMut.isPending}
      />
    </div>
  );
}


interface MaterialDetailCardProps {
  material: Material;
  onEdit: () => void;
  onDelete: () => void;
  onDeleteFile: (fileId: number) => void;
  deletingFile: boolean;
}

type PreviewableType = "pdf" | "png" | "txt" | "pptx";

function getPreviewableType(t: string | null | undefined): PreviewableType {
  if (t === "pdf" || t === "png" || t === "txt" || t === "pptx") return t;
  return "pdf";
}

function InlineFilePreview({ file }: { file: Material["files"][number] }) {
  const ft = getPreviewableType(file.file_type);
  const url = file.file_url;

  if (!url) {
    return (
      <div className="rounded-md border bg-muted/40 p-6 text-center text-xs text-muted-foreground">
        File tidak tersedia untuk pratinjau.
      </div>
    );
  }

  if (ft === "png") {
    return (
      <div className="rounded-md border bg-muted/30 p-2 flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={file.file_name ?? "preview"}
          className="max-h-[480px] w-auto max-w-full rounded object-contain"
          loading="lazy"
        />
      </div>
    );
  }

  if (ft === "pdf") {
    return (
      <div className="rounded-md border bg-muted/30 overflow-hidden">
        <iframe
          src={url}
          title={file.file_name ?? "PDF preview"}
          className="w-full h-[640px] bg-white"
          loading="lazy"
        />
      </div>
    );
  }

  if (ft === "txt") {
    return (
      <div className="rounded-md border bg-muted/30 overflow-hidden">
        <iframe
          src={url}
          title={file.file_name ?? "Text preview"}
          className="w-full h-[400px] bg-white"
          loading="lazy"
        />
      </div>
    );
  }

  // pptx — jika sudah dikonversi ke PDF oleh server, render PDF inline.
  // Jika belum (mis. konversi gagal / platform tanpa PowerPoint), fallback ke
  // catatan + tombol download.
  if (ft === "pptx") {
    if (file.converted_pdf_url) {
      return (
        <div className="rounded-md border bg-muted/30 overflow-hidden">
          <iframe
            src={file.converted_pdf_url}
            title={`${file.file_name ?? "PPTX"} (pratinjau PDF)`}
            className="w-full h-[640px] bg-white"
            loading="lazy"
          />
          <div className="px-3 py-2 text-xs text-muted-foreground bg-muted/40 border-t flex items-center justify-between">
            <span>Pratinjau dikonversi otomatis dari .pptx ke .pdf oleh server.</span>
            <a
              href={url}
              target="_blank"
              rel="noopener"
              download
              className="text-primary hover:underline inline-flex items-center gap-1"
            >
              <Download className="h-3 w-3" />
              Unduh PPTX asli
            </a>
          </div>
        </div>
      );
    }
    return (
      <div className="rounded-md border bg-amber-50 border-amber-200 p-4 flex items-start gap-3">
        <Presentation className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0 text-sm">
          <p className="font-medium text-amber-900">
            File presentasi (.pptx) tidak dapat ditampilkan langsung di browser.
          </p>
          <p className="text-amber-800 mt-1">
            Unduh file untuk membukanya di PowerPoint, Google Slides, atau LibreOffice Impress.
          </p>
          <div className="mt-3 flex gap-2">
            <Button asChild size="sm" variant="default">
              <a href={url} target="_blank" rel="noopener" download>
                <Download className="h-4 w-4 mr-1" />
                Unduh {file.file_name ?? "PPTX"}
              </a>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

function MaterialDetailCard({
  material: m,
  onEdit,
  onDelete,
  onDeleteFile,
  deletingFile,
}: MaterialDetailCardProps) {
  return (
    <div className="rounded-md border bg-card overflow-hidden">
      <div className="flex items-start gap-2 p-3 bg-muted/20">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-medium">{m.title}</p>
            <Badge variant="outline" className="font-mono text-xs">
              Minggu {m.week}
            </Badge>
          </div>
          {m.description ? (
            <p className="text-xs text-muted-foreground mt-0.5">{m.description}</p>
          ) : null}
        </div>
        <div className="flex gap-1 shrink-0">
          <Button variant="ghost" size="icon" onClick={onEdit} title="Edit materi">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            title="Hapus materi (dan semua file-nya)"
            className="text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      {m.files && m.files.length > 0 ? (
        <ul className="divide-y">
          {m.files.map((f, idx) => {
            const ft = getPreviewableType(f.file_type);
            return (
              <li key={`${f.id ?? "legacy"}-${idx}`} className="p-3 space-y-3 hover:bg-muted/20 transition-colors">
                <div className="flex items-center gap-3">
                  {ft === "png" && f.file_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={f.file_url}
                      alt={f.file_name ?? ""}
                      className="h-10 w-10 rounded object-cover border shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded border bg-muted flex items-center justify-center shrink-0">
                      {ft === "pdf" ? (
                        <FileText className="h-5 w-5 text-red-500" />
                      ) : ft === "pptx" ? (
                        <BookOpen className="h-5 w-5 text-amber-500" />
                      ) : ft === "txt" ? (
                        <FileText className="h-5 w-5 text-slate-500" />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" title={f.file_name ?? ""}>
                      {f.file_name ?? "(tanpa nama)"}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <FileTypeBadge type={ft} />
                      <span>-</span>
                      <span>{f.file_size_formatted}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {f.file_url ? (
                      <Button asChild variant="outline" size="sm" title="Buka di tab baru">
                        <a href={f.file_url} target="_blank" rel="noopener">
                          <ExternalLink className="h-4 w-4 mr-1" />
                          Buka
                        </a>
                      </Button>
                    ) : null}
                    {f.id != null ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDeleteFile(f.id!)}
                        disabled={deletingFile}
                        title="Hapus file ini saja"
                        className="text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    ) : null}
                  </div>
                </div>
                <InlineFilePreview file={f} />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="p-3 text-xs text-muted-foreground italic">Belum ada file.</p>
      )}
    </div>
  );
}

