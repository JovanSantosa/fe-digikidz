import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, apiDelete, apiGet, apiPost } from "@/lib/api";
import type { AxiosProgressEvent, AxiosRequestConfig } from "axios";
import type { Material, MaterialFilters, PaginatedResponse } from "@/types/api";

export interface MaterialFormValues {
  level_id: number;
  week: number;
  title: string;
  description?: string | null;
  /** Legacy single-file (untuk backward compat) */
  file?: File | null;
  /** Multi-file: beberapa file di-upload sekaligus untuk 1 materi */
  files?: File[];
}

export function useMaterialsByLevel(levelId: number | null) {
  return useQuery({
    queryKey: ["materials", "by-level", levelId],
    queryFn: () => apiGet<Material[]>(`/levels/${levelId}/materials`),
    enabled: levelId != null,
  });
}

export function useAllMaterials(filters: MaterialFilters = {}) {
  return useQuery({
    queryKey: ["materials", "all", filters],
    queryFn: () => {
      const params: Record<string, string | number> = {};
      if (filters.per_page) params.per_page = filters.per_page;
      if (filters.page) params.page = filters.page;
      if (filters.search) params.search = filters.search;
      if (filters.level_id) params.level_id = filters.level_id;
      if (filters.age_group_id) params.age_group_id = filters.age_group_id;
      return apiGet<PaginatedResponse<Material>>("/materials", { params });
    },
  });
}

export function useMaterial(id: number | null) {
  return useQuery({
    queryKey: ["materials", id],
    queryFn: () => apiGet<Material>(`/materials/${id}`),
    enabled: id != null,
  });
}

export function useCreateMaterial(levelId?: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      values,
      onUploadProgress,
    }: {
      values: MaterialFormValues;
      onUploadProgress?: (e: AxiosProgressEvent) => void;
    }) => {
      const form = new FormData();
      form.append("level_id", String(values.level_id));
      form.append("week", String(values.week));
      form.append("title", values.title);
      if (values.description) form.append("description", values.description);
      // Multi-file lebih diutamakan dari pada single file.
      if (values.files && values.files.length > 0) {
        values.files.forEach((f) => form.append("files[]", f));
      } else if (values.file) {
        form.append("file", values.file);
      }
      const config: AxiosRequestConfig = {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (e.total && onUploadProgress) onUploadProgress(e);
        },
      };
      return apiPost<Material>("/materials", form, config);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["materials"] });
      if (levelId != null) {
        qc.invalidateQueries({ queryKey: ["levels", levelId] });
      }
    },
  });
}

export function useUpdateMaterial(levelId?: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: number;
      values: MaterialFormValues;
    }) => {
      const form = new FormData();
      form.append("level_id", String(values.level_id));
      form.append("week", String(values.week));
      form.append("title", values.title);
      if (values.description) form.append("description", values.description);
      if (values.files && values.files.length > 0) {
        values.files.forEach((f) => form.append("files[]", f));
      } else if (values.file) {
        form.append("file", values.file);
      }
      form.append("_method", "PUT");
      return apiPost<Material>(`/materials/${id}`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["materials"] });
      if (levelId != null) {
        qc.invalidateQueries({ queryKey: ["levels", levelId] });
      }
    },
  });
}

export function useDeleteMaterial(levelId?: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiDelete(`/materials/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["materials"] });
      if (levelId != null) {
        qc.invalidateQueries({ queryKey: ["levels", levelId] });
      }
    },
  });
}

export function useDeleteMaterialFile(levelId?: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fileId: number) => apiDelete(`/material-files/${fileId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["materials"] });
      if (levelId != null) {
        qc.invalidateQueries({ queryKey: ["levels", levelId] });
      }
    },
  });
}

export function getMaterialDownloadUrl(id: number): string {
  return `${api.defaults.baseURL}/materials/${id}/download`;
}

export function getMaterialFileDownloadUrl(fileUrl: string | null): string | null {
  // File URL sudah absolut (dari server), langsung pakai.
  return fileUrl ?? null;
}
