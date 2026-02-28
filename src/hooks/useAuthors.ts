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

export const authorKeys = {
  all: ['authors'] as const,
  list: (params: AuthorParams) => [...authorKeys.all, 'list', params] as const,
};

interface AuthorParams {
  limit?: number;
  offset?: number;
  q?: string;
}

export function useAuthors(params: AuthorParams = {}) {
  const searchParams = new URLSearchParams();
  if (params.limit != null) searchParams.set('limit', String(params.limit));
  if (params.offset != null) searchParams.set('offset', String(params.offset));
  if (params.q) searchParams.set('q', params.q);
  const queryString = searchParams.toString();

  return useQuery({
    queryKey: authorKeys.list(params),
    queryFn: () =>
      fetchJson<{ authors?: any[] }>(`/api/v1/authors${queryString ? `?${queryString}` : ''}`),
    select: (data) => data.authors || [],
  });
}
