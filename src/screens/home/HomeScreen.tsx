import React, { useState, useCallback } from 'react';
import {
  View,
  TextInput,
  FlatList,
  RefreshControl,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useStories, useFeed } from '../../hooks/useStories';
import { StoryCard } from '../../components/StoryCard';
import { EmptyState } from '../../components/EmptyState';
import { colors, fonts, spacing } from '../../constants/theme';
import type { Story } from '../../types';

type RootStackParamList = {
  StoryDetail: { storyId: string };
  [key: string]: unknown;
};

export function HomeScreen() {
  const navigation = useNavigation();
  const { userId, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const storiesQuery = isAuthenticated && userId
    ? useFeed(String(userId))
    : useStories(searchQuery);

  const {
    data: stories = [],
    isLoading,
    isRefetching,
    refetch,
  } = storiesQuery;

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleStoryPress = useCallback(
    (story: Story) => {
      (navigation as any).navigate('StoryDetail', { storyId: String(story.id) });
    },
    [navigation]
  );

  const handleSearchSubmit = () => {
    if (isAuthenticated && userId) return;
    refetch();
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={20} color={colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search stories..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearchSubmit}
          returnKeyType="search"
        />
      </View>

      {stories.length === 0 ? (
        <EmptyState
          icon="book-outline"
          title="No stories yet"
          message={
            isAuthenticated
              ? 'Your feed is empty. Discover more stories!'
              : 'Sign in to see your personalized feed.'
          }
        />
      ) : (
        <FlatList
          data={stories as Story[]}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <View style={styles.cardWrapper}>
              <StoryCard story={item} onPress={() => handleStoryPress(item)} />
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    margin: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...fonts.body,
    paddingVertical: spacing.md,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  cardWrapper: {
    marginBottom: spacing.md,
  },
});
