import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '../services/api';

export const userKeys = {
  all: ['user'],
  profile: (userId: string | number) => [...userKeys.all, 'profile', userId],
  stories: (userId: string | number, viewerId?: string | number) => [
    ...userKeys.all,
    'stories',
    userId,
    viewerId ?? '',
  ],
  favorites: (userId: string | number) => [...userKeys.all, 'favorites', userId],
  favoriteIds: (userId: string | number) => [
    ...userKeys.all,
    'favorite-ids',
    userId,
  ],
  reading: (userId: string | number) => [...userKeys.all, 'reading', userId],
  drafts: (userId: string | number) => [...userKeys.all, 'drafts', userId],
  followers: (userId: string | number) => [...userKeys.all, 'followers', userId],
  following: (userId: string | number) => [...userKeys.all, 'following', userId],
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

export function useUserProfile(userId: string | number) {
  return useQuery({
    queryKey: userKeys.profile(userId),
    queryFn: () =>
      fetchJsonWithAuth<{ profile?: unknown }>(
        `/api/v1/users/${userId}/profile`,
      ),
    enabled: !!userId,
    select: (data) => data.profile,
  });
}

export function useFavorites(userId: string | number) {
  return useQuery({
    queryKey: userKeys.favorites(userId),
    queryFn: () =>
      fetchJsonWithAuth<{ favorites?: unknown[] }>(
        `/api/v1/users/${userId}/favorites`,
      ),
    enabled: !!userId,
    select: (data) => data.favorites || [],
  });
}

export function useFavoriteIds(userId: string | number) {
  return useQuery({
    queryKey: userKeys.favoriteIds(userId),
    queryFn: () =>
      fetchJsonWithAuth<{ favoriteIds?: number[] }>(
        `/api/v1/users/${userId}/favorite-ids`,
      ),
    enabled: !!userId,
    select: (data) => new Set(data.favoriteIds || []),
  });
}

export function useCurrentlyReading(userId: string | number) {
  return useQuery({
    queryKey: userKeys.reading(userId),
    queryFn: () =>
      fetchJsonWithAuth<{ reading?: unknown[] }>(
        `/api/v1/users/${userId}/reading`,
      ),
    enabled: !!userId,
    select: (data) => data.reading || [],
  });
}

export function useAddFavorite(userId: string | number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (storyId: number) =>
      fetchJsonWithAuth(`/api/v1/users/${userId}/favorites`, {
        method: 'POST',
        body: JSON.stringify({ storyId }),
      }),
    onMutate: async (storyId) => {
      await queryClient.cancelQueries({
        queryKey: userKeys.favoriteIds(userId),
      });

      const previousIds = queryClient.getQueryData(
        userKeys.favoriteIds(userId),
      );

      queryClient.setQueryData(
        userKeys.favoriteIds(userId),
        (old: { favoriteIds?: number[] } | undefined) => ({
          favoriteIds: [...(old?.favoriteIds || []), storyId],
        }),
      );

      return { previousIds };
    },
    onError: (err, storyId, context) => {
      queryClient.setQueryData(
        userKeys.favoriteIds(userId),
        (context as { previousIds: unknown }).previousIds,
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.favorites(userId) });
      queryClient.invalidateQueries({ queryKey: userKeys.favoriteIds(userId) });
    },
  });
}

export function useRemoveFavorite(userId: string | number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (storyId: number) =>
      fetchJsonWithAuth(`/api/v1/users/${userId}/favorites/${storyId}`, {
        method: 'DELETE',
      }),
    onMutate: async (storyId) => {
      await queryClient.cancelQueries({
        queryKey: userKeys.favoriteIds(userId),
      });

      const previousIds = queryClient.getQueryData(
        userKeys.favoriteIds(userId),
      );

      queryClient.setQueryData(
        userKeys.favoriteIds(userId),
        (old: { favoriteIds?: number[] } | undefined) => ({
          favoriteIds: (old?.favoriteIds || []).filter((id) => id !== storyId),
        }),
      );

      return { previousIds };
    },
    onError: (err, storyId, context) => {
      queryClient.setQueryData(
        userKeys.favoriteIds(userId),
        (context as { previousIds: unknown }).previousIds,
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.favorites(userId) });
      queryClient.invalidateQueries({ queryKey: userKeys.favoriteIds(userId) });
    },
  });
}

export function useUpdateReadingProgress(userId: string | number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      storyId,
      progress,
      currentPage,
    }: {
      storyId: number;
      progress?: number;
      currentPage?: number;
    }) =>
      fetchJsonWithAuth(`/api/v1/users/${userId}/reading/${storyId}`, {
        method: 'PUT',
        body: JSON.stringify({ progress, currentPage }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.reading(userId) });
    },
  });
}

export function useDrafts(userId: string | number) {
  return useQuery({
    queryKey: userKeys.drafts(userId),
    queryFn: () =>
      fetchJsonWithAuth<{ drafts?: unknown[] }>(
        `/api/v1/drafts?userId=${userId}`,
      ),
    enabled: !!userId,
    select: (data) => data.drafts || [],
  });
}

export function useFollowUser(currentUserId: string | number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (targetUserId: string | number) =>
      fetchJsonWithAuth(`/api/v1/users/${targetUserId}/follow`, {
        method: 'POST',
        body: JSON.stringify({ followerId: currentUserId }),
      }),
    onSuccess: (_, targetUserId) => {
      queryClient.invalidateQueries({
        queryKey: userKeys.following(currentUserId),
      });
      queryClient.invalidateQueries({
        queryKey: userKeys.followers(targetUserId),
      });
      queryClient.invalidateQueries({
        queryKey: userKeys.profile(targetUserId),
      });
    },
  });
}

export function useUnfollowUser(currentUserId: string | number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (targetUserId: string | number) =>
      fetchJsonWithAuth(
        `/api/v1/users/${targetUserId}/follow?followerId=${currentUserId}`,
        { method: 'DELETE' },
      ),
    onSuccess: (_, targetUserId) => {
      queryClient.invalidateQueries({
        queryKey: userKeys.following(currentUserId),
      });
      queryClient.invalidateQueries({
        queryKey: userKeys.followers(targetUserId),
      });
      queryClient.invalidateQueries({
        queryKey: userKeys.profile(targetUserId),
      });
    },
  });
}

export function useIsFollowing(
  currentUserId: string | number,
  targetUserId: string | number,
) {
  return useQuery({
    queryKey: [...userKeys.all, 'is-following', currentUserId, targetUserId],
    queryFn: () =>
      fetchJsonWithAuth<{ isFollowing?: boolean }>(
        `/api/v1/users/${currentUserId}/is-following/${targetUserId}`,
      ),
    enabled:
      !!currentUserId &&
      !!targetUserId &&
      currentUserId !== targetUserId,
    select: (data) => data.isFollowing,
  });
}

export function useUserStories(
  userId: string | number,
  viewerId?: string | number,
) {
  return useQuery({
    queryKey: userKeys.stories(userId, viewerId),
    queryFn: () =>
      fetchJsonWithAuth<{ stories?: unknown[] }>(
        `/api/v1/users/${userId}/stories?viewerId=${viewerId ?? ''}`,
      ),
    enabled: !!userId,
    select: (data) => data.stories || [],
  });
}

export function useFollowers(userId: string | number) {
  return useQuery({
    queryKey: userKeys.followers(userId),
    queryFn: () =>
      fetchJsonWithAuth<{ followers?: unknown[] }>(
        `/api/v1/users/${userId}/followers`,
      ),
    enabled: !!userId,
    select: (data) => data.followers || [],
  });
}

export function useFollowing(userId: string | number) {
  return useQuery({
    queryKey: userKeys.following(userId),
    queryFn: () =>
      fetchJsonWithAuth<{ following?: unknown[] }>(
        `/api/v1/users/${userId}/following`,
      ),
    enabled: !!userId,
    select: (data) => data.following || [],
  });
}

export function useUpdateProfile(userId: string | number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      fetchJsonWithAuth(`/api/v1/users/${userId}/profile`, {
        method: 'PUT',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.profile(userId) });
    },
  });
}

export function useDeleteDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string | number) =>
      fetchJsonWithAuth(`/api/v1/drafts/${jobId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['user', 'drafts'],
      });
    },
  });
}
