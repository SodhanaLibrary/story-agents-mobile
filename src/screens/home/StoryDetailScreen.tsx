import React, { useCallback } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useStory } from '../../hooks/useStories';
import {
  useAddFavorite,
  useRemoveFavorite,
  useFavoriteIds,
  useUpdateReadingProgress,
} from '../../hooks/useUser';
import { StoryViewer } from '../../components/StoryViewer';
import { colors } from '../../constants/theme';
import type { Story } from '../../types';

type RouteParams = { storyId: string };

export function StoryDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { storyId } = (route.params ?? {}) as RouteParams;
  const { userId, isAuthenticated } = useAuth();

  const { data: storyData, isLoading } = useStory(storyId);
  const story = storyData as Story | undefined;
  const { data: favoriteIds = new Set<number>() } = useFavoriteIds(userId ?? 0);
  const addFavorite = useAddFavorite(userId ?? 0);
  const removeFavorite = useRemoveFavorite(userId ?? 0);
  const updateProgress = useUpdateReadingProgress(userId ?? 0);

  const isFavorite = story ? favoriteIds.has(story.id) : false;

  const handleClose = useCallback(() => {
    (navigation as any).goBack();
  }, [navigation]);

  const handleFavorite = useCallback(() => {
    if (!story || !userId) return;
    if (isFavorite) {
      removeFavorite.mutate(story.id);
    } else {
      addFavorite.mutate(story.id);
    }
  }, [story, userId, isFavorite, addFavorite, removeFavorite]);

  const handlePageChange = useCallback(
    (page: number) => {
      if (!story || !userId) return;
      updateProgress.mutate({
        storyId: story.id,
        currentPage: page,
        progress: page / ((story.pageCount ?? 0) || 1),
      });
    },
    [story, userId, updateProgress]
  );

  if (isLoading || !story) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <StoryViewer
      story={story as Story}
      onClose={handleClose}
      onPageChange={handlePageChange}
      onFavorite={isAuthenticated ? handleFavorite : undefined}
      isFavorite={isFavorite}
    />
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});
