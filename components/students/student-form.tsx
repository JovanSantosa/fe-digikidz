"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DependentSelect } from "@/components/ui/dependent-select";
import { useAgeGroups } from "@/hooks/use-age-groups";
import { useLevelsByAgeGroup } from "@/hooks/use-levels";

export const studentSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi").max(150),
  birth_date: z.string().optional().nullable(),
  gender: z.enum(["L", "P"]).nullable(),
  parent_name: z.string().optional().nullable(),
  parent_phone: z.string().optional().nullable(),
  age_group_id: z.number().int().nullable(),
  level_id: z.number().int().nullable(),
  status: z.enum(["active", "inactive"]),
  notes: z.string().optional().nullable(),
});

export type StudentFormValues = z.infer<typeof studentSchema>;

interface StudentFormProps {
  defaultValues?: Partial<StudentFormValues>;
  onSubmit: (values: StudentFormValues) => void;
  isLoading?: boolean;
  id?: string; // for form id
}

export function StudentForm({ defaultValues, onSubmit, id = "student-form" }: StudentFormProps) {
  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      name: "",
      birth_date: null,
      gender: null,
      parent_name: "",
      parent_phone: "",
      age_group_id: null,
      level_id: null,
      status: "active",
      notes: "",
      ...defaultValues,
    },
  });

  const ageGroupId = form.watch("age_group_id");
  const { data: ageGroups } = useAgeGroups();
  const { data: levels, isLoading: levelsLoading } = useLevelsByAgeGroup(ageGroupId ?? null);

  // When age group changes, clear level
  useEffect(() => {
    const sub = form.watch((value, { name }) => {
      if (name === "age_group_id") {
        form.setValue("level_id", null);
      }
    });
    return () => sub.unsubscribe();
  }, [form]);

  return (
    <Form {...form}>
      <form id={id} onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nama</FormLabel>
              <FormControl>
                <Input placeholder="Nama lengkap" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="birth_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tanggal Lahir</FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    value={field.value ?? ""}
                    onChange={(e) => field.onChange(e.target.value || null)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Gender</FormLabel>
                <Select
                  value={field.value ?? ""}
                  onValueChange={(v) => field.onChange(v === "" ? null : v)}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="L">Laki-laki</SelectItem>
                    <SelectItem value="P">Perempuan</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="parent_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nama Orang Tua</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="parent_phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>No. HP Orang Tua</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <DependentSelect
          parentLabel="Age Group"
          parentValue={ageGroupId}
          onParentChange={(v) => form.setValue("age_group_id", v, { shouldValidate: true })}
          parentOptions={ageGroups?.map((a) => ({ id: a.id, name: a.name })) ?? []}
          childLabel="Level"
          childValue={form.watch("level_id")}
          onChildChange={(v) => form.setValue("level_id", v, { shouldValidate: true })}
          childOptions={levels?.map((l) => ({ id: l.id, name: l.name })) ?? []}
          childIsLoading={levelsLoading}
        />

        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="active">Aktif</SelectItem>
                  <SelectItem value="inactive">Tidak Aktif</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Catatan</FormLabel>
              <FormControl>
                <Textarea rows={3} {...field} value={field.value ?? ""} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <button type="submit" id={`${id}-submit`} className="hidden" />
      </form>
    </Form>
  );
}
