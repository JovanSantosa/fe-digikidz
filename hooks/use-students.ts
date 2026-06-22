import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import type { PaginatedResponse, Student, StudentFilters } from "@/types/api";

export type { StudentFilters };

export interface StudentFormValues {
  name: string;
  birth_date: string | null;
  gender: "L" | "P" | null;
  parent_name?: string | null;
  parent_phone?: string | null;
  age_group_id: number | null;
  level_id: number | null;
  status: "active" | "inactive";
  notes?: string | null;
}

export function useStudents(filters: StudentFilters) {
  const params = new URLSearchParams();
  if (filters.age_group_id) params.set("age_group_id", String(filters.age_group_id));
  if (filters.level_id) params.set("level_id", String(filters.level_id));
  if (filters.status) params.set("status", filters.status);
  if (filters.search) params.set("search", filters.search);
  if (filters.per_page) params.set("per_page", String(filters.per_page));
  if (filters.page) params.set("page", String(filters.page));
  const qs = params.toString();
  return useQuery({
    queryKey: ["students", filters],
    queryFn: () => apiGet<PaginatedResponse<Student>>(`/students${qs ? `?${qs}` : ""}`),
  });
}

export function useStudent(id: number | null) {
  return useQuery({
    queryKey: ["students", id],
    queryFn: () => apiGet<Student>(`/students/${id}`),
    enabled: id != null,
  });
}

export function useCreateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (values: StudentFormValues) => apiPost<Student>("/students", values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateStudent(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (values: StudentFormValues) => apiPut<Student>(`/students/${id}`, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students"] });
      qc.invalidateQueries({ queryKey: ["students", id] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiDelete(`/students/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
