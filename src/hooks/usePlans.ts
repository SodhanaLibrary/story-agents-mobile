import { useQuery } from '@tanstack/react-query';
import { fetchWithAuth } from '../services/api';

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetchWithAuth(url);
  const text = await res.text();
  if (!res.ok) {
    let msg = res.statusText;
    try { const j = text ? JSON.parse(text) : {}; msg = j.message ?? j.error ?? msg; } catch { if (text) msg = text; }
    throw new Error(msg);
  }
  return (text ? JSON.parse(text) : undefined) as T;
}

export const planKeys = {
  all: ['plans'] as const,
  status: () => [...planKeys.all, 'status'] as const,
};

export function usePlansStatus() {
  return useQuery({
    queryKey: planKeys.status(),
    queryFn: () => fetchJson('/api/v1/plans/status'),
  });
}
