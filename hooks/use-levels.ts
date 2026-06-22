import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import type { LevelDetail, LevelListItem } from "@/types/api";

export interface LevelFormValues {
  age_group_id: number;
  name: string;
  order: number;
  description?: string | null;
  total_weeks: number | null;
}

export function useLevelsByAgeGroup(ageGroupId: number | null) {
  return useQuery({
    queryKey: ["levels", "by-age-group", ageGroupId],
    queryFn: () => apiGet<LevelListItem[]>(`/age-groups/${ageGroupId}/levels`),
    enabled: ageGroupId != null,
  });
}

export function useLevel(id: number | null) {
  return useQuery({
    queryKey: ["levels", id],
    queryFn: () => apiGet<LevelDetail>(`/levels/${id}`),
    enabled: id != null,
  });
}

export function useCreateLevel(ageGroupId?: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (values: LevelFormValues) => apiPost<LevelListItem>("/levels", values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["levels"] });
      if (ageGroupId != null) {
        qc.invalidateQueries({ queryKey: ["age-groups", ageGroupId] });
      }
      qc.invalidateQueries({ queryKey: ["age-groups"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateLevel(ageGroupId?: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id: number; values: LevelFormValues }) =>
      apiPut<LevelListItem>(`/levels/${id}`, values),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["levels"] });
      qc.invalidateQueries({ queryKey: ["levels", vars.id] });
      if (ageGroupId != null) {
        qc.invalidateQueries({ queryKey: ["age-groups", ageGroupId] });
      }
      qc.invalidateQueries({ queryKey: ["age-groups"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteLevel(ageGroupId?: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiDelete(`/levels/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["levels"] });
      if (ageGroupId != null) {
        qc.invalidateQueries({ queryKey: ["age-groups", ageGroupId] });
      }
      qc.invalidateQueries({ queryKey: ["age-groups"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
