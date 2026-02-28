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

export const orgKeys = {
  all: ['orgs'] as const,
  list: () => [...orgKeys.all, 'list'] as const,
  detail: (id: number) => [...orgKeys.all, 'detail', id] as const,
};

export function useOrgs(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: orgKeys.list(),
    queryFn: () => fetchJson<{ organizations?: any[] }>('/api/v1/orgs'),
    select: (data) => data.organizations || [],
    enabled: options.enabled !== false,
  });
}

export function useOrg(orgId: number) {
  return useQuery({
    queryKey: orgKeys.detail(orgId),
    queryFn: () => fetchJson(`/api/v1/orgs/${orgId}`),
    enabled: !!orgId,
  });
}

export function useCreateOrg() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; description?: string }) =>
      fetchJson('/api/v1/orgs', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orgKeys.list() });
    },
  });
}

export function useUpdateOrg(orgId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      fetchJson(`/api/v1/orgs/${orgId}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orgKeys.list() });
      qc.invalidateQueries({ queryKey: orgKeys.detail(orgId) });
    },
  });
}

export function useAddOrgMember(orgId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (email: string) =>
      fetchJson(`/api/v1/orgs/${orgId}/members`, {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orgKeys.detail(orgId) });
    },
  });
}

export function useRemoveOrgMember(orgId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (memberId: number) =>
      fetchJson(`/api/v1/orgs/${orgId}/members/${memberId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orgKeys.detail(orgId) });
    },
  });
}

export function useSetOrgMemberRole(orgId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ memberId, role }: { memberId: number; role: string }) =>
      fetchJson(`/api/v1/orgs/${orgId}/members/${memberId}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orgKeys.detail(orgId) });
    },
  });
}

export function useLeaveOrg(orgId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      fetchJson(`/api/v1/orgs/${orgId}/leave`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orgKeys.list() });
    },
  });
}
