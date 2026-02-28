import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../constants/theme';
import type { Story, StoryPage } from '../types';

export interface StoryViewerProps {
  story: Story;
  initialPage?: number;
  onClose: () => void;
  onPageChange?: (page: number) => void;
  onFavorite?: () => void;
  isFavorite?: boolean;
}

export function StoryViewer({
  story,
  initialPage = 0,
  onClose,
  onPageChange,
  onFavorite,
  isFavorite,
}: StoryViewerProps) {
  const { width } = useWindowDimensions();
  const flatListRef = useRef<FlatList>(null);
  const [currentPage, setCurrentPage] = useState(initialPage);

  const coverUrl = story.coverUrl ?? story.cover?.illustrationUrl ?? '';
  const pages: StoryPage[] = story.storyPages?.pages ?? [];
  const totalPages = 1 + pages.length;

  const handleMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offset = e.nativeEvent.contentOffset.x;
      const index = Math.round(offset / width);
      setCurrentPage(index);
      onPageChange?.(index + 1);
    },
    [width, onPageChange]
  );

  const renderCoverPage = () => (
    <View style={[styles.page, { width }]}>
      <View style={styles.coverPageContent}>
        {coverUrl ? (
          <Image
            source={{ uri: coverUrl }}
            style={styles.coverImage}
            contentFit="contain"
          />
        ) : (
          <View style={[styles.coverImage, styles.coverPlaceholder]} />
        )}
        <Text style={styles.coverTitle}>{story.title}</Text>
        {story.author?.name ? (
          <Text style={styles.coverAuthor}>by {story.author.name}</Text>
        ) : null}
      </View>
    </View>
  );

  const renderContentPage = ({ item, index }: { item: StoryPage; index: number }) => (
    <View style={[styles.page, { width }]}>
      <View style={styles.contentPage}>
        {item.illustrationUrl ? (
          <Image
            source={{ uri: item.illustrationUrl }}
            style={styles.pageIllustration}
            contentFit="cover"
          />
        ) : null}
        <Text style={styles.pageText}>{item.text}</Text>
      </View>
    </View>
  );

  const data = [null, ...pages];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={onClose}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={28} color={colors.text} />
        </TouchableOpacity>
        {onFavorite ? (
          <TouchableOpacity
            style={styles.headerButton}
            onPress={onFavorite}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={26}
              color={isFavorite ? colors.error : colors.text}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <FlatList
        ref={flatListRef}
        data={data}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        initialScrollIndex={Math.min(initialPage, totalPages - 1)}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        keyExtractor={(_, index) => String(index)}
        renderItem={({ item, index }) =>
          index === 0
            ? renderCoverPage()
            : renderContentPage({ item: item as StoryPage, index: index - 1 })
        }
      />

      <View style={styles.pageIndicator}>
        <Text style={styles.pageIndicatorText}>
          Page {currentPage + 1} of {totalPages}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    zIndex: 10,
  },
  headerButton: {},
  page: {
    flex: 1,
    justifyContent: 'center',
  },
  coverPageContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  coverImage: {
    width: 200,
    height: 280,
    borderRadius: 8,
  },
  coverPlaceholder: {
    backgroundColor: colors.surfaceVariant,
  },
  coverTitle: {
    ...fonts.title,
    marginTop: spacing.lg,
    textAlign: 'center',
  },
  coverAuthor: {
    ...fonts.caption,
    marginTop: spacing.sm,
  },
  contentPage: {
    flex: 1,
    padding: spacing.lg,
  },
  pageIllustration: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  pageText: {
    ...fonts.body,
    lineHeight: 24,
  },
  pageIndicator: {
    padding: spacing.md,
    alignItems: 'center',
  },
  pageIndicatorText: {
    ...fonts.caption,
  },
});
