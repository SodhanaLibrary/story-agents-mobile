import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { colors, fonts, spacing } from '../../constants/theme';
import type { Volume, Story } from '../../types';
import { fetchWithAuth } from '../../services/api';
import { StoryCard } from '../../components/StoryCard';
import { EmptyState } from '../../components/EmptyState';

type RouteParams = { volumeId: number };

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

async function fetchVolume(volumeId: number): Promise<Volume> {
  const res = await fetchWithAuth(`/api/v1/volumes/${volumeId}`);
  return parseJsonResponse<Volume>(res);
}

async function fetchVolumeStories(volumeId: number): Promise<Story[]> {
  const res = await fetchWithAuth(`/api/v1/volumes/${volumeId}/stories`);
  const data = await parseJsonResponse<{ stories?: Story[] }>(res);
  return data.stories ?? [];
}

export function VolumeDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const volumeId = (route.params as RouteParams)?.volumeId;

  const { data: volume, isLoading: volumeLoading } = useQuery({
    queryKey: ['volumes', volumeId],
    queryFn: () => fetchVolume(volumeId!),
    enabled: !!volumeId,
  });

  const {
    data: stories = [],
    isLoading: storiesLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['volumes', volumeId, 'stories'],
    queryFn: () => fetchVolumeStories(volumeId!),
    enabled: !!volumeId,
  });

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleStoryPress = useCallback(
    (story: Story) => {
      (navigation as any).navigate('StoryDetail', { storyId: String(story.id) });
    },
    [navigation]
  );

  if (!volumeId) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Invalid volume</Text>
      </View>
    );
  }

  if (volumeLoading || !volume) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const isLoading = volumeLoading || storiesLoading;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{volume.title}</Text>
        {volume.description ? (
          <Text style={styles.description}>{volume.description}</Text>
        ) : null}
        <Text style={styles.meta}>
          {(volume as Volume & { storyCount?: number }).storyCount ??
            stories.length}{' '}
          stories
        </Text>
      </View>

      {stories.length === 0 ? (
        <EmptyState
          icon="book-outline"
          title="No stories in this volume"
          message="Stories added to this volume will appear here."
        />
      ) : (
        <FlatList
          data={stories as Story[]}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <View style={styles.cardWrapper}>
              <StoryCard
                story={item}
                onPress={() => handleStoryPress(item)}
              />
            </View>
          )}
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
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  errorText: {
    ...fonts.body,
    color: colors.textSecondary,
  },
  header: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...fonts.title,
    marginBottom: spacing.sm,
  },
  description: {
    ...fonts.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  meta: {
    ...fonts.caption,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  cardWrapper: {
    marginBottom: spacing.md,
  },
});
