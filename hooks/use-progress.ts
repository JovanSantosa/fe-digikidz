import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import type { StudentProgress } from "@/types/api";

export interface MarkProgressValues {
  level_id: number;
  week: number;
  completed_at: string;
  notes?: string;
}

export function useStudentProgress(studentId: number | null) {
  return useQuery({
    queryKey: ["students", studentId, "progress"],
    queryFn: () => apiGet<StudentProgress>(`/students/${studentId}/progress`),
    enabled: studentId != null,
  });
}

export function useMarkProgress(studentId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (values: MarkProgressValues) =>
      apiPost(`/students/${studentId}/progress`, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students", studentId, "progress"] });
      qc.invalidateQueries({ queryKey: ["students", studentId] });
    },
  });
}

export function useUnmarkProgress(studentId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (progressId: number) =>
      apiDelete(`/students/${studentId}/progress/${progressId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students", studentId, "progress"] });
      qc.invalidateQueries({ queryKey: ["students", studentId] });
    },
  });
}
