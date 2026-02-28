import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useOpenStories, useVoteOpenStory } from '../../hooks/useOpenStories';
import { EmptyState } from '../../components/EmptyState';
import { colors, fonts, spacing } from '../../constants/theme';
import type { OpenStory } from '../../types';

export function OpenStoriesScreen() {
  const navigation = useNavigation();
  const {
    data: stories = [],
    isLoading,
    isRefetching,
    refetch,
  } = useOpenStories();
  const voteMutation = useVoteOpenStory();

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleStoryPress = useCallback(
    (story: OpenStory) => {
      (navigation as any).navigate('OpenStoryDetail', { storyId: String(story.id) });
    },
    [navigation]
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (stories.length === 0) {
    return (
      <EmptyState
        icon="folder-open-outline"
        title="No open stories"
        message="Story submissions will appear here when available."
      />
    );
  }

  return (
    <FlatList
      data={stories as OpenStory[]}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.card}
          onPress={() => handleStoryPress(item)}
          activeOpacity={0.8}
        >
          <View style={styles.cardContent}>
            <Text style={styles.title} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.author}>{item.authorName}</Text>
            {item.genre ? (
              <View style={styles.genreChip}>
                <Text style={styles.genreText}>{item.genre}</Text>
              </View>
            ) : null}
            <View style={styles.stats}>
              <View style={styles.stat}>
                <Ionicons name="thumbs-up-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.statText}>{item.votes ?? 0}</Text>
              </View>
              <View style={styles.stat}>
                <Ionicons name="chatbubble-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.statText}>{item.commentCount ?? 0}</Text>
              </View>
            </View>
          </View>
          <TouchableOpacity
            style={styles.voteButton}
            onPress={(e) => {
              e.stopPropagation();
              voteMutation.mutate({
                storyId: item.id,
                vote: !item.hasVoted,
              });
            }}
            disabled={voteMutation.isPending}
          >
            <Ionicons
              name={item.hasVoted ? 'thumbs-up' : 'thumbs-up-outline'}
              size={22}
              color={item.hasVoted ? colors.primary : colors.textSecondary}
            />
          </TouchableOpacity>
        </TouchableOpacity>
      )}
      contentContainerStyle={styles.listContent}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={handleRefresh}
          tintColor={colors.primary}
        />
      }
    />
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
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  cardContent: {
    flex: 1,
  },
  title: {
    ...fonts.subtitle,
    marginBottom: spacing.xs,
  },
  author: {
    ...fonts.caption,
    marginBottom: spacing.sm,
  },
  genreChip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
    marginBottom: spacing.sm,
  },
  genreText: {
    ...fonts.caption,
    fontSize: 11,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statText: {
    ...fonts.caption,
  },
  voteButton: {
    padding: spacing.sm,
  },
});
