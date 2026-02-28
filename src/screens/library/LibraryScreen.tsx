import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useUserStories } from '../../hooks/useUser';
import {
  useFavorites,
  useDrafts,
  useCurrentlyReading,
  useFavoriteIds,
  useAddFavorite,
  useRemoveFavorite,
} from '../../hooks/useUser';
import { StoryCard } from '../../components/StoryCard';
import { EmptyState } from '../../components/EmptyState';
import { colors, fonts, spacing } from '../../constants/theme';
import type { Story, Draft } from '../../types';

type Section = 'my-stories' | 'favorites' | 'drafts' | 'reading';

export function LibraryScreen() {
  const navigation = useNavigation();
  const { userId, isAuthenticated } = useAuth();
  const [activeSection, setActiveSection] = useState<Section>('my-stories');

  const { width } = useWindowDimensions();
  const buttonWidth = (width - spacing.md * 5) / 4;

  const myStoriesQuery = useUserStories(userId ?? 0);
  const favoritesQuery = useFavorites(userId ?? 0);
  const draftsQuery = useDrafts(userId ?? 0);
  const readingQuery = useCurrentlyReading(userId ?? 0);
  const favoriteIds = useFavoriteIds(userId ?? 0).data ?? new Set<number>();
  const addFavorite = useAddFavorite(userId ?? 0);
  const removeFavorite = useRemoveFavorite(userId ?? 0);

  const queries = {
    'my-stories': myStoriesQuery,
    favorites: favoritesQuery,
    drafts: draftsQuery,
    reading: readingQuery,
  };

  const currentQuery = queries[activeSection];
  const { data: sectionData = [], isLoading, isRefetching, refetch } = currentQuery;

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleStoryPress = useCallback(
    (story: Story) => {
      (navigation as any).navigate('StoryDetail', { storyId: String(story.id) });
    },
    [navigation]
  );

  const handleFavorite = useCallback(
    (story: Story) => {
      if (!userId) return;
      if (favoriteIds.has(story.id)) {
        removeFavorite.mutate(story.id);
      } else {
        addFavorite.mutate(story.id);
      }
    },
    [userId, favoriteIds, addFavorite, removeFavorite]
  );

  const handleResumeDraft = useCallback(
    (draft: Draft) => {
      (navigation as any).navigate('CreateStory', { jobId: draft.jobId });
    },
    [navigation]
  );

  if (!isAuthenticated) {
    return (
      <EmptyState
        icon="library-outline"
        title="Sign in to view your library"
        message="Your stories, favorites, and drafts will appear here."
      />
    );
  }

  const sections: { key: Section; label: string }[] = [
    { key: 'my-stories', label: 'My Stories' },
    { key: 'favorites', label: 'Favorites' },
    { key: 'drafts', label: 'Drafts' },
    { key: 'reading', label: 'Reading' },
  ];

  const renderStoryItem = ({ item }: { item: Story }) => (
    <View style={styles.cardWrapper}>
      <StoryCard
        story={item}
        onPress={() => handleStoryPress(item)}
        onFavorite={() => handleFavorite(item)}
        isFavorite={favoriteIds.has(item.id)}
      />
    </View>
  );

  const renderReadingItem = ({ item }: { item: { story: Story; currentPage?: number; progress?: number } }) => {
    const story = item.story ?? item;
    const progress = (item as any).currentPage ?? (item as any).progress;
    return (
      <View style={styles.cardWrapper}>
        <StoryCard story={story as Story} onPress={() => handleStoryPress(story as Story)} />
        {progress != null ? (
          <Text style={styles.progressText}>
            Page {(item as any).currentPage ?? Math.round(((item as any).progress ?? 0) * 100)}%
          </Text>
        ) : null}
      </View>
    );
  };

  const renderDraftItem = ({ item }: { item: Draft }) => (
    <View style={styles.draftCard}>
      <Text style={styles.draftTitle} numberOfLines={1}>
        {(item as any).title ?? item.story?.slice?.(0, 50) ?? 'Untitled'}
      </Text>
      <Text style={styles.draftPreview} numberOfLines={2}>
        {typeof item.story === 'string' ? item.story.slice(0, 120) : ''}
      </Text>
      <View style={styles.draftMeta}>
        {item.genre ? (
          <View style={styles.genreChip}>
            <Text style={styles.genreText}>{item.genre}</Text>
          </View>
        ) : null}
        <Text style={styles.phaseText}>{item.phase}</Text>
      </View>
      <TouchableOpacity
        style={styles.resumeButton}
        onPress={() => handleResumeDraft(item)}
      >
        <Text style={styles.resumeButtonText}>Resume</Text>
      </TouchableOpacity>
    </View>
  );

  const listData = sectionData as (Story | Draft | { story: Story; currentPage?: number; progress?: number })[];
  const isStoryList = activeSection === 'my-stories' || activeSection === 'favorites';

  const renderItem = ({ item }: { item: Story | Draft | { story: Story; currentPage?: number; progress?: number } }) => {
    if (activeSection === 'drafts') {
      return renderDraftItem({ item: item as Draft });
    }
    if (activeSection === 'reading') {
      return renderReadingItem({
        item: item as { story: Story; currentPage?: number; progress?: number },
      });
    }
    return renderStoryItem({ item: item as Story });
  };

  const keyExtractor = (item: Story | Draft | { story: Story; currentPage?: number; progress?: number }) =>
    activeSection === 'drafts'
      ? (item as Draft).jobId
      : String((item as any).id ?? (item as any).story?.id);

  return (
    <View style={styles.container}>
      <View style={styles.segmentedControl}>
        {sections.map(({ key, label }) => (
          <TouchableOpacity
            key={key}
            style={[
              styles.segmentButton,
              { width: buttonWidth },
              activeSection === key && styles.segmentButtonActive,
            ]}
            onPress={() => setActiveSection(key)}
          >
            <Text
              style={[
                styles.segmentText,
                activeSection === key && styles.segmentTextActive,
              ]}
              numberOfLines={1}
            >
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isStoryList && listData.length === 0 ? (
        <EmptyState
          icon={
            activeSection === 'favorites' ? 'heart-outline' : 'book-outline'
          }
          title={
            activeSection === 'favorites'
              ? 'No favorites yet'
              : 'No stories yet'
          }
          message={
            activeSection === 'favorites'
              ? 'Tap the heart on any story to add it here.'
              : 'Your published stories will appear here.'
          }
        />
      ) : activeSection === 'drafts' && listData.length === 0 ? (
        <EmptyState
          icon="document-outline"
          title="No drafts"
          message="Start creating a story to see drafts here."
        />
      ) : activeSection === 'reading' && listData.length === 0 ? (
        <EmptyState
          icon="book-outline"
          title="Nothing in progress"
          message="Start reading a story to continue here."
        />
      ) : (
        <FlatList
          data={listData}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching && !isLoading}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  segmentedControl: {
    flexDirection: 'row',
    padding: spacing.md,
    gap: spacing.sm,
  },
  segmentButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  segmentText: {
    ...fonts.caption,
    fontSize: 11,
  },
  segmentTextActive: {
    color: colors.background,
    fontWeight: '600',
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  cardWrapper: {
    marginBottom: spacing.md,
  },
  progressText: {
    ...fonts.caption,
    marginTop: spacing.xs,
    marginLeft: spacing.sm,
  },
  draftCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  draftTitle: {
    ...fonts.subtitle,
    marginBottom: spacing.sm,
  },
  draftPreview: {
    ...fonts.caption,
    marginBottom: spacing.sm,
  },
  draftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  genreChip: {
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  genreText: {
    ...fonts.caption,
    fontSize: 11,
  },
  phaseText: {
    ...fonts.caption,
  },
  resumeButton: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  resumeButtonText: {
    ...fonts.subtitle,
    fontSize: 14,
    color: colors.background,
  },
});
