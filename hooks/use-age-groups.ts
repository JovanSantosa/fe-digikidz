import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPut, apiPost } from "@/lib/api";
import type { AgeGroup, AgeGroupDetail } from "@/types/api";

export interface AgeGroupFormValues {
  name: string;
  min_age: number | null;
  max_age: number | null;
  description?: string | null;
}

export function useAgeGroups() {
  return useQuery({
    queryKey: ["age-groups"],
    queryFn: () => apiGet<AgeGroup[]>("/age-groups"),
  });
}

export function useAgeGroup(id: number | null) {
  return useQuery({
    queryKey: ["age-groups", id],
    queryFn: () => apiGet<AgeGroupDetail>(`/age-groups/${id}`),
    enabled: id != null,
  });
}

export function useCreateAgeGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (values: AgeGroupFormValues) => apiPost<AgeGroup>("/age-groups", values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["age-groups"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateAgeGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id: number; values: AgeGroupFormValues }) =>
      apiPut<AgeGroup>(`/age-groups/${id}`, values),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["age-groups"] });
      qc.invalidateQueries({ queryKey: ["age-groups", vars.id] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteAgeGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiDelete(`/age-groups/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["age-groups"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
