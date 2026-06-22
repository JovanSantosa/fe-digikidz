import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import type {
  PaginatedResponse,
  TeachingSessionDetail,
  TeachingSessionListItem,
} from "@/types/api";

export interface TeachingSessionFormValues {
  session_date: string;
  title?: string | null;
  notes?: string | null;
  student_ids: number[];
}

export function useTeachingSessions(filters: { per_page?: number; page?: number } = {}) {
  return useQuery({
    queryKey: ["teaching-sessions", filters],
    queryFn: () => {
      const params: Record<string, string | number> = {};
      if (filters.per_page) params.per_page = filters.per_page;
      if (filters.page) params.page = filters.page;
      return apiGet<PaginatedResponse<TeachingSessionListItem>>("/teaching-sessions", { params });
    },
  });
}

export function useTeachingSession(id: number | null) {
  return useQuery({
    queryKey: ["teaching-sessions", id],
    queryFn: () => apiGet<TeachingSessionDetail>(`/teaching-sessions/${id}`),
    enabled: id != null,
  });
}

export function useCreateTeachingSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (values: TeachingSessionFormValues) =>
      apiPost<TeachingSessionListItem>("/teaching-sessions", values),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["teaching-sessions"] }),
  });
}

export function useUpdateTeachingSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id: number; values: Partial<TeachingSessionFormValues> }) =>
      apiPut<TeachingSessionListItem>(`/teaching-sessions/${id}`, values),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["teaching-sessions"] });
      qc.invalidateQueries({ queryKey: ["teaching-sessions", vars.id] });
    },
  });
}

export function useDeleteTeachingSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiDelete(`/teaching-sessions/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["teaching-sessions"] }),
  });
}

export function useAddSessionStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ sessionId, studentId }: { sessionId: number; studentId: number }) =>
      apiPost(`/teaching-sessions/${sessionId}/students`, { student_id: studentId }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["teaching-sessions"] });
      qc.invalidateQueries({ queryKey: ["teaching-sessions", vars.sessionId] });
    },
  });
}

export function useRemoveSessionStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ sessionId, studentId }: { sessionId: number; studentId: number }) =>
      apiDelete(`/teaching-sessions/${sessionId}/students/${studentId}`),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["teaching-sessions"] });
      qc.invalidateQueries({ queryKey: ["teaching-sessions", vars.sessionId] });
    },
  });
}
