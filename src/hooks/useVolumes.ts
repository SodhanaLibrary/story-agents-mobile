import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '../services/api';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetchWithAuth(url, options);
  const text = await res.text();
  if (!res.ok) {
    let msg = res.statusText;
    try { const j = text ? JSON.parse(text) : {}; msg = j.message ?? j.error ?? msg; } catch { if (text) msg = text; }
    throw new Error(msg);
  }
  return (text ? JSON.parse(text) : undefined) as T;
}

export const volumeKeys = {
  all: ['volumes'] as const,
  byUser: (userId: number) => [...volumeKeys.all, 'user', userId] as const,
  detail: (volumeId: number) => [...volumeKeys.all, 'detail', volumeId] as const,
  stories: (volumeId: number) => [...volumeKeys.all, 'stories', volumeId] as const,
};

export function useVolumes(userId: number) {
  return useQuery({
    queryKey: volumeKeys.byUser(userId),
    queryFn: () => fetchJson<{ volumes?: any[] }>(`/api/v1/users/${userId}/volumes`),
    enabled: !!userId,
    select: (data) => data.volumes || [],
  });
}

export function useVolume(volumeId: number) {
  return useQuery({
    queryKey: volumeKeys.detail(volumeId),
    queryFn: () => fetchJson(`/api/v1/volumes/${volumeId}`),
    enabled: !!volumeId,
  });
}

export function useVolumeStories(volumeId: number) {
  return useQuery({
    queryKey: volumeKeys.stories(volumeId),
    queryFn: () => fetchJson<{ stories?: any[] }>(`/api/v1/volumes/${volumeId}/stories`),
    enabled: !!volumeId,
    select: (data) => data.stories || [],
  });
}

export function useCreateVolume(userId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { title: string; description?: string }) =>
      fetchJson(`/api/v1/users/${userId}/volumes`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: volumeKeys.byUser(userId) });
    },
  });
}

export function useUpdateVolume(userId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ volumeId, ...body }: { volumeId: number; title?: string; description?: string }) =>
      fetchJson(`/api/v1/volumes/${volumeId}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: volumeKeys.byUser(userId) });
    },
  });
}

export function useDeleteVolume(userId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (volumeId: number) =>
      fetchJson(`/api/v1/volumes/${volumeId}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: volumeKeys.byUser(userId) });
    },
  });
}
