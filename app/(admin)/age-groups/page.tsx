"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil, Trash2, Eye, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { FormModal } from "@/components/ui/form-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  useAgeGroups,
  useCreateAgeGroup,
  useDeleteAgeGroup,
  useUpdateAgeGroup,
  type AgeGroupFormValues,
} from "@/hooks/use-age-groups";
import { getErrorMessage } from "@/lib/api";
import type { AgeGroup } from "@/types/api";

const formSchema = z
  .object({
    name: z.string().min(1, "Nama wajib diisi").max(100),
    min_age: z.number().int().min(0).nullable(),
    max_age: z.number().int().min(0).nullable(),
    description: z.string().optional().nullable(),
  })
  .refine(
    (v) => v.min_age == null || v.max_age == null || v.min_age <= v.max_age,
    { message: "Min age harus <= max age", path: ["min_age"] }
  );

type FormValues = z.infer<typeof formSchema>;

export default function AgeGroupsPage() {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AgeGroup | null>(null);
  const [deleting, setDeleting] = useState<AgeGroup | null>(null);

  const { data, isLoading } = useAgeGroups();
  const createMut = useCreateAgeGroup();
  const updateMut = useUpdateAgeGroup();
  const deleteMut = useDeleteAgeGroup();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", min_age: null, max_age: null, description: "" },
  });

  const openCreate = () => {
    setEditing(null);
    form.reset({ name: "", min_age: null, max_age: null, description: "" });
    setModalOpen(true);
  };

  const openEdit = (ag: AgeGroup) => {
    setEditing(ag);
    form.reset({
      name: ag.name,
      min_age: ag.min_age,
      max_age: ag.max_age,
      description: ag.description ?? "",
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    const payload: AgeGroupFormValues = {
      name: values.name,
      min_age: values.min_age,
      max_age: values.max_age,
      description: values.description ?? null,
    };
    try {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, values: payload });
        toast.success("Age group diperbarui");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Age group dibuat");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onDelete = async () => {
    if (!deleting) return;
    try {
      await deleteMut.mutateAsync(deleting.id);
      toast.success("Age group dihapus");
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns: DataTableColumn<AgeGroup>[] = [
    { key: "name", header: "Nama", render: (r) => <span className="font-medium">{r.name}</span> },
    {
      key: "age",
      header: "Rentang Usia",
      render: (r) => (r.min_age != null || r.max_age != null ? `${r.min_age ?? "?"} - ${r.max_age ?? "?"} tahun` : "-"),
    },
    {
      key: "desc",
      header: "Deskripsi",
      className: "hidden md:table-cell",
      render: (r) => <span className="text-muted-foreground line-clamp-1">{r.description ?? "-"}</span>,
    },
    { key: "levels", header: "Levels", render: (r) => r.levels_count },
    { key: "students", header: "Siswa", render: (r) => r.students_count },
    {
      key: "actions",
      header: "Aksi",
      className: "text-right",
      render: (r) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/age-groups/${r.id}`);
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
              openEdit(r);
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
              setDeleting(r);
            }}
            title="Hapus"
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Age Groups</h1>
          <p className="text-sm text-muted-foreground">Kelola kelompok usia dan level</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Tambah Age Group
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Age Group</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={data ?? []}
            isLoading={isLoading}
            rowKey={(r) => r.id}
            onRowClick={(r) => router.push(`/age-groups/${r.id}`)}
            emptyMessage="Belum ada age group."
          />
        </CardContent>
      </Card>

      <FormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? "Edit Age Group" : "Tambah Age Group"}
        onSubmit={form.handleSubmit(onSubmit)}
        isLoading={createMut.isPending || updateMut.isPending}
      >
        <Form {...form}>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nama</FormLabel>
                <FormControl>
                  <Input placeholder="Contoh: 7-8 Tahun" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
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
              control={form.control}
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
            control={form.control}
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
        </Form>
      </FormModal>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus Age Group"
        description={`Yakin ingin menghapus "${deleting?.name}"? Aksi ini tidak dapat dibatalkan.`}
        confirmText="Hapus"
        onConfirm={onDelete}
        isLoading={deleteMut.isPending}
      />
    </div>
  );
}
