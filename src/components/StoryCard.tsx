import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../constants/theme';
import type { Story } from '../types';

const COVER_HEIGHT = 180;

export interface StoryCardProps {
  story: Story;
  onPress: () => void;
  onFavorite?: () => void;
  isFavorite?: boolean;
}

export function StoryCard({ story, onPress, onFavorite, isFavorite }: StoryCardProps) {
  const coverUrl =
    story.coverUrl ??
    story.cover?.illustrationUrl ??
    '';
  const authorName = story.author?.name ?? 'Unknown';
  const pageCount = story.pageCount ?? story.storyPages?.pages?.length ?? 0;

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={onPress}
    >
      <View style={styles.coverContainer}>
        {coverUrl ? (
          <Image
            source={{ uri: coverUrl }}
            style={styles.cover}
            contentFit="cover"
          />
        ) : (
          <View style={[styles.cover, styles.coverPlaceholder]} />
        )}
        {onFavorite ? (
          <TouchableOpacity
            style={styles.favoriteButton}
            onPress={(e) => {
              e.stopPropagation();
              onFavorite();
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={24}
              color={isFavorite ? colors.error : colors.text}
            />
          </TouchableOpacity>
        ) : null}
        {pageCount > 0 ? (
          <View style={styles.pageBadge}>
            <Text style={styles.pageBadgeText}>{pageCount} pg</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {story.title}
        </Text>
        <Text style={styles.author} numberOfLines={1}>
          {authorName}
        </Text>
        {story.genre ? (
          <View style={styles.genreChip}>
            <Text style={styles.genreText}>{story.genre}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  cardPressed: {
    opacity: 0.9,
  },
  coverContainer: {
    position: 'relative',
    height: COVER_HEIGHT,
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  coverPlaceholder: {
    backgroundColor: colors.surfaceVariant,
  },
  favoriteButton: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  pageBadge: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
    backgroundColor: colors.overlay,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  pageBadgeText: {
    ...fonts.caption,
  },
  content: {
    padding: spacing.md,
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
  },
  genreText: {
    ...fonts.caption,
    fontSize: 11,
  },
});
