"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil, Plus, Trash2, Eye, ArrowLeft, BookOpen } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { FormModal } from "@/components/ui/form-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useAgeGroup, useUpdateAgeGroup } from "@/hooks/use-age-groups";
import {
  useCreateLevel,
  useDeleteLevel,
  useLevelsByAgeGroup,
  useUpdateLevel,
  type LevelFormValues,
} from "@/hooks/use-levels";
import { getErrorMessage } from "@/lib/api";
import type { LevelListItem } from "@/types/api";

const ageGroupFormSchema = z
  .object({
    name: z.string().min(1, "Nama wajib diisi"),
    min_age: z.number().int().min(0).nullable(),
    max_age: z.number().int().min(0).nullable(),
    description: z.string().optional().nullable(),
  })
  .refine((v) => v.min_age == null || v.max_age == null || v.min_age <= v.max_age, {
    message: "Min age harus <= max age",
    path: ["min_age"],
  });

type AgeGroupForm = z.infer<typeof ageGroupFormSchema>;

const levelFormSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  order: z.number().int().min(1, "Order minimal 1"),
  total_weeks: z.number().int().min(1).nullable(),
  description: z.string().optional().nullable(),
});

type LevelForm = z.infer<typeof levelFormSchema>;

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function AgeGroupDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const ageGroupId = Number(id);
  const { data, isLoading, refetch } = useAgeGroup(ageGroupId);
  const { data: levels, isLoading: levelsLoading } = useLevelsByAgeGroup(ageGroupId);
  const updateAgeGroup = useUpdateAgeGroup();
  const createLevel = useCreateLevel(ageGroupId);
  const updateLevel = useUpdateLevel(ageGroupId);
  const deleteLevel = useDeleteLevel(ageGroupId);

  const [editOpen, setEditOpen] = useState(false);
  const [levelModal, setLevelModal] = useState(false);
  const [editingLevel, setEditingLevel] = useState<LevelListItem | null>(null);
  const [deletingLevel, setDeletingLevel] = useState<LevelListItem | null>(null);

  const agForm = useForm<AgeGroupForm>({
    resolver: zodResolver(ageGroupFormSchema),
    defaultValues: { name: "", min_age: null, max_age: null, description: "" },
  });
  const lvForm = useForm<LevelForm>({
    resolver: zodResolver(levelFormSchema),
    defaultValues: { name: "", order: 1, total_weeks: null, description: "" },
  });

  const openEditAgeGroup = () => {
    if (!data) return;
    agForm.reset({
      name: data.name,
      min_age: data.min_age,
      max_age: data.max_age,
      description: data.description ?? "",
    });
    setEditOpen(true);
  };

  const submitEditAgeGroup = async (values: AgeGroupForm) => {
    try {
      await updateAgeGroup.mutateAsync({
        id: ageGroupId,
        values: {
          name: values.name,
          min_age: values.min_age,
          max_age: values.max_age,
          description: values.description ?? null,
        },
      });
      toast.success("Age group diperbarui");
      setEditOpen(false);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openCreateLevel = () => {
    setEditingLevel(null);
    const nextOrder = (levels?.length ?? 0) + 1;
    lvForm.reset({ name: "", order: nextOrder, total_weeks: null, description: "" });
    setLevelModal(true);
  };

  const openEditLevel = (lv: LevelListItem) => {
    setEditingLevel(lv);
    lvForm.reset({
      name: lv.name,
      order: lv.order,
      total_weeks: lv.total_weeks,
      description: lv.description ?? "",
    });
    setLevelModal(true);
  };

  const submitLevel = async (values: LevelForm) => {
    const payload: LevelFormValues = {
      age_group_id: ageGroupId,
      name: values.name,
      order: values.order,
      total_weeks: values.total_weeks,
      description: values.description ?? null,
    };
    try {
      if (editingLevel) {
        await updateLevel.mutateAsync({ id: editingLevel.id, values: payload });
        toast.success("Level diperbarui");
      } else {
        await createLevel.mutateAsync(payload);
        toast.success("Level dibuat");
      }
      setLevelModal(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onDeleteLevel = async () => {
    if (!deletingLevel) return;
    try {
      await deleteLevel.mutateAsync(deletingLevel.id);
      toast.success("Level dihapus");
      setDeletingLevel(null);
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
        <p className="text-muted-foreground">Age group tidak ditemukan.</p>
        <Button asChild className="mt-4">
          <Link href="/age-groups">Kembali</Link>
        </Button>
      </div>
    );
  }

  const levelColumns: DataTableColumn<LevelListItem>[] = [
    { key: "name", header: "Nama", render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "order", header: "Order", render: (r) => r.order },
    { key: "weeks", header: "Total Minggu", render: (r) => r.total_weeks ?? "-" },
    { key: "students", header: "Jumlah Anak", render: (r) => r.students_count },
    { key: "materials", header: "Materi", render: (r) => r.materials_count },
    {
      key: "actions",
      header: "Aksi",
      className: "text-right",
      render: (r) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => window.location.assign(`/levels/${r.id}`)}
            title="Lihat Materi"
          >
            <BookOpen className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => openEditLevel(r)} title="Edit">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeletingLevel(r)} title="Hapus">
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/age-groups">
          <ArrowLeft className="h-4 w-4" />
          Kembali ke daftar
        </Link>
      </Button>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <div>
            <CardTitle className="text-xl">{data.name}</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {data.min_age != null || data.max_age != null
                ? `${data.min_age ?? "?"} - ${data.max_age ?? "?"} tahun`
                : "Tidak ada batasan usia"}
            </p>
            {data.description ? (
              <p className="text-sm text-muted-foreground mt-2">{data.description}</p>
            ) : null}
            <p className="text-xs text-muted-foreground mt-2">{data.students_count} siswa terdaftar</p>
          </div>
          <Button variant="outline" size="sm" onClick={openEditAgeGroup}>
            <Pencil className="h-4 w-4" />
            Edit
          </Button>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Daftar Level</CardTitle>
          <Button size="sm" onClick={openCreateLevel}>
            <Plus className="h-4 w-4" />
            Tambah Level
          </Button>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={levelColumns}
            data={levels ?? []}
            isLoading={levelsLoading}
            rowKey={(r) => r.id}
            onRowClick={(r) => window.location.assign(`/levels/${r.id}`)}
            emptyMessage="Belum ada level. Tambah level pertama untuk age group ini."
          />
        </CardContent>
      </Card>

      <FormModal
        open={editOpen}
        onOpenChange={setEditOpen}
        title="Edit Age Group"
        onSubmit={agForm.handleSubmit(submitEditAgeGroup)}
        isLoading={updateAgeGroup.isPending}
      >
        <Form {...agForm}>
          <FormField
            control={agForm.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nama</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={agForm.control}
              name="min_age"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Min Age</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(e.target.value === "" ? null : Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={agForm.control}
              name="max_age"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max Age</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(e.target.value === "" ? null : Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={agForm.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Deskripsi</FormLabel>
                <FormControl>
                  <Textarea rows={3} {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Form>
      </FormModal>

      <FormModal
        open={levelModal}
        onOpenChange={setLevelModal}
        title={editingLevel ? "Edit Level" : "Tambah Level"}
        onSubmit={lvForm.handleSubmit(submitLevel)}
        isLoading={createLevel.isPending || updateLevel.isPending}
      >
        <Form {...lvForm}>
          <FormField
            control={lvForm.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nama</FormLabel>
                <FormControl>
                  <Input placeholder="Level 1 - Pengenalan" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={lvForm.control}
              name="order"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Order</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      value={field.value}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={lvForm.control}
              name="total_weeks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total Minggu</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(e.target.value === "" ? null : Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={lvForm.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Deskripsi (opsional)</FormLabel>
                <FormControl>
                  <Textarea rows={3} {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <p className="text-xs text-muted-foreground">
            Age group: <span className="font-medium">{data.name}</span>
          </p>
        </Form>
      </FormModal>

      <ConfirmDialog
        open={!!deletingLevel}
        onOpenChange={(o) => !o && setDeletingLevel(null)}
        title="Hapus Level"
        description={`Yakin ingin menghapus level "${deletingLevel?.name}"?`}
        confirmText="Hapus"
        onConfirm={onDeleteLevel}
        isLoading={deleteLevel.isPending}
      />
    </div>
  );
}
