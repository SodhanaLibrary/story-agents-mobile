import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '../services/api';

export const storyKeys = {
  all: ['stories'],
  lists: () => [...storyKeys.all, 'list'],
  list: (filters: unknown) => [...storyKeys.lists(), filters],
  feed: (userId: string) => [...storyKeys.all, 'feed', userId],
  search: (query: string) => [...storyKeys.all, 'search', query],
  details: () => [...storyKeys.all, 'detail'],
  detail: (id: string) => [...storyKeys.details(), id],
};

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const json = text ? JSON.parse(text) : {};
      msg = json.message ?? json.error ?? msg;
    } catch {
      if (text) msg = text;
    }
    throw new Error(msg);
  }
  return (text ? JSON.parse(text) : undefined) as T;
}

async function fetchJsonWithAuth<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetchWithAuth(url, options);
  return parseJsonResponse<T>(res);
}

export function useStories(searchQuery = '') {
  return useQuery({
    queryKey: searchQuery ? storyKeys.search(searchQuery) : storyKeys.lists(),
    queryFn: () => {
      const url = searchQuery
        ? `/api/v1/stories?q=${encodeURIComponent(searchQuery)}`
        : '/api/v1/stories';
      return fetchJsonWithAuth<{ stories?: unknown[] }>(url);
    },
    select: (data) => data.stories || [],
  });
}

export function useFeed(userId: string) {
  return useQuery({
    queryKey: storyKeys.feed(userId),
    queryFn: () =>
      fetchJsonWithAuth<{ stories?: unknown[] }>(
        `/api/v1/feed?userId=${userId}`,
      ),
    enabled: !!userId,
    select: (data) => data.stories || [],
  });
}

export function useStory(storyId: string) {
  return useQuery({
    queryKey: storyKeys.detail(storyId),
    queryFn: () => fetchJsonWithAuth(`/api/v1/stories/${storyId}`),
    enabled: !!storyId,
  });
}

export function useCreateStory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (storyData: unknown) =>
      fetchJsonWithAuth('/api/v1/stories', {
        method: 'POST',
        body: JSON.stringify(storyData),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: storyKeys.lists() });
    },
  });
}

export function useDeleteStory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (storyId: string) =>
      fetchJsonWithAuth(`/api/v1/stories/${storyId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: storyKeys.lists() });
    },
  });
}

export function usePublishStory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (storyData: unknown) =>
      fetchJsonWithAuth('/api/v1/stories/publish', {
        method: 'POST',
        body: JSON.stringify(storyData),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: storyKeys.lists() });
    },
  });
}
