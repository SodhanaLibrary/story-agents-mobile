import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '../services/api';
import type { OpenStory } from '../types';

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

export const openStoryKeys = {
  all: ['open-stories'],
  lists: () => [...openStoryKeys.all, 'list'],
  detail: (id: string) => [...openStoryKeys.all, 'detail', id],
};

export function useOpenStories() {
  return useQuery({
    queryKey: openStoryKeys.lists(),
    queryFn: async () => {
      const res = await fetchWithAuth('/api/v1/open-stories');
      const data = await parseJsonResponse<{ openStories?: OpenStory[]; stories?: OpenStory[] }>(res);
      return data.openStories ?? data.stories ?? [];
    },
  });
}

export function useOpenStory(storyId: string) {
  return useQuery({
    queryKey: openStoryKeys.detail(storyId),
    queryFn: async () => {
      const res = await fetchWithAuth(`/api/v1/open-stories/${storyId}`);
      return parseJsonResponse<OpenStory>(res);
    },
    enabled: !!storyId,
  });
}

export function useVoteOpenStory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ storyId, vote }: { storyId: number; vote: boolean }) => {
      const options: RequestInit = vote
        ? { method: 'POST', body: JSON.stringify({}) }
        : { method: 'DELETE' };
      const res = await fetchWithAuth(
        `/api/v1/open-stories/${storyId}/vote`,
        options
      );
      return parseJsonResponse<OpenStory>(res);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: openStoryKeys.lists() });
      if (data?.id) {
        queryClient.invalidateQueries({ queryKey: openStoryKeys.detail(String(data.id)) });
      }
    },
  });
}

export interface OpenStoryComment {
  id: number;
  content: string;
  userId: number;
  authorName?: string;
  createdAt: string;
}

export function useOpenStoryComments(storyId: string) {
  return useQuery({
    queryKey: [...openStoryKeys.detail(storyId), 'comments'],
    queryFn: async () => {
      const res = await fetchWithAuth(`/api/v1/open-stories/${storyId}/comments`);
      const data = await parseJsonResponse<{ comments?: OpenStoryComment[] }>(res);
      return data.comments ?? [];
    },
    enabled: !!storyId,
  });
}

export function useAddOpenStoryComment(storyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (content: string) => {
      const res = await fetchWithAuth(`/api/v1/open-stories/${storyId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      return parseJsonResponse<OpenStoryComment>(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: openStoryKeys.detail(storyId) });
      queryClient.invalidateQueries({ queryKey: [...openStoryKeys.detail(storyId), 'comments'] });
      queryClient.invalidateQueries({ queryKey: openStoryKeys.lists() });
    },
  });
}
