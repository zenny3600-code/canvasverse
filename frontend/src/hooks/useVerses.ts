import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import { apiDelete, apiGet, apiPatch, apiPost, ApiError } from "@/lib/api";
import type { AnalyzeRequest, Beat, ExportResponse, MetaResponse, Verse, VerseCreate, VerseUpdate } from "@/lib/types";

export interface VerseFilters {
  q?: string;
  mood?: string;
  language?: string;
}

export function errorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg);
  }
  return fallback;
}

export function useMeta() {
  return useQuery({ queryKey: ["meta"], queryFn: () => apiGet<MetaResponse>("/meta"), staleTime: 5 * 60_000 });
}

export function useVerses(filters: VerseFilters = {}) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.mood) params.set("mood", filters.mood);
  if (filters.language) params.set("language", filters.language);
  const qs = params.toString();
  return useQuery({
    queryKey: ["verses", filters],
    queryFn: () => apiGet<Verse[]>(`/verses${qs ? `?${qs}` : ""}`),
  });
}

export function useVerse(id: string | undefined) {
  return useQuery({
    queryKey: ["verse", id],
    queryFn: () => apiGet<Verse>(`/verses/${id}`),
    enabled: !!id && id !== "new",
  });
}

function useVerseWriter() {
  const qc = useQueryClient();
  return (v: Verse) => {
    qc.setQueryData(["verse", v.id], v);
    qc.invalidateQueries({ queryKey: ["verses"] });
  };
}

export function useCreateVerse() {
  const write = useVerseWriter();
  return useMutation({ mutationFn: (body: VerseCreate) => apiPost<Verse>("/verses", body), onSuccess: write });
}

export function useReanalyze(id: string) {
  const write = useVerseWriter();
  return useMutation({
    mutationFn: (body: AnalyzeRequest) => apiPost<Verse>(`/verses/${id}/analyze`, body),
    onSuccess: write,
  });
}

export function useUpdateVerse(id: string) {
  const write = useVerseWriter();
  return useMutation({ mutationFn: (body: VerseUpdate) => apiPatch<Verse>(`/verses/${id}`, body), onSuccess: write });
}

export function useRestyle(id: string) {
  const write = useVerseWriter();
  return useMutation({
    mutationFn: (style: string) => apiPost<Verse>(`/verses/${id}/style`, { style }),
    onSuccess: write,
  });
}

export function useGenerateImage(id: string) {
  const write = useVerseWriter();
  return useMutation({
    mutationFn: (beat: Beat) => apiPost<Verse>(`/verses/${id}/images`, { beat }),
    onSuccess: write,
  });
}

export function useDeleteVerse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(`/verses/${id}`),
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: ["verse", id] });
      qc.invalidateQueries({ queryKey: ["verses"] });
    },
  });
}

export function useExport(id: string) {
  return useMutation({
    mutationFn: (format: "md" | "json") => apiGet<ExportResponse>(`/verses/${id}/export?format=${format}`),
  });
}

// <img> can't send headers, so the stored preview is requested with a short-lived ?auth= token.
export function useImageSrc(imageId: string | undefined) {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: ["image-src", imageId],
    queryFn: async () => `/api/images/${imageId}?auth=${encodeURIComponent((await getToken()) ?? "")}`,
    enabled: !!imageId,
    staleTime: Infinity,
  });
}
