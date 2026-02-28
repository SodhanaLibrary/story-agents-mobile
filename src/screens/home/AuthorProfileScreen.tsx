import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { colors, fonts, spacing } from '../../constants/theme';
import type { UserProfile, Story } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  useUserProfile,
  useUserStories,
  useIsFollowing,
  useFollowUser,
  useUnfollowUser,
} from '../../hooks/useUser';
import { StoryCard } from '../../components/StoryCard';
import { EmptyState } from '../../components/EmptyState';

type RouteParams = { userId: number };

export function AuthorProfileScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { userId: currentUserId } = useAuth();
  const userId = (route.params as RouteParams)?.userId;

  const { data: profile, isLoading, isRefetching, refetch } = useUserProfile(userId ?? 0);
  const { data: stories = [], refetch: refetchStories } = useUserStories(
    userId ?? 0,
    currentUserId ?? undefined
  );
  const { data: isFollowing } = useIsFollowing(currentUserId ?? 0, userId ?? 0);
  const followMutation = useFollowUser(currentUserId ?? 0);
  const unfollowMutation = useUnfollowUser(currentUserId ?? 0);

  const handleRefresh = useCallback(() => {
    refetch();
    refetchStories();
  }, [refetch, refetchStories]);

  const handleFollowToggle = useCallback(() => {
    if (!userId || !currentUserId || userId === currentUserId) return;
    if (isFollowing) {
      unfollowMutation.mutate(userId);
    } else {
      followMutation.mutate(userId);
    }
  }, [userId, currentUserId, isFollowing, followMutation, unfollowMutation]);

  const handleMessage = useCallback(() => {
    if (!userId || !profile) return;
    (navigation as any).navigate('ProfileTab', {
      screen: 'Chat',
      params: { userId, name: (profile as UserProfile).name },
    });
  }, [navigation, userId, profile]);

  const handleStoryPress = useCallback(
    (story: Story) => {
      (navigation as any).navigate('StoryDetail', { storyId: String(story.id) });
    },
    [navigation]
  );

  const handleFollowersPress = useCallback(() => {
    if (!userId) return;
    (navigation as any).navigate('Followers', { userId, type: 'followers' });
  }, [navigation, userId]);

  const handleFollowingPress = useCallback(() => {
    if (!userId) return;
    (navigation as any).navigate('Followers', { userId, type: 'following' });
  }, [navigation, userId]);

  if (!userId) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Invalid profile</Text>
      </View>
    );
  }

  if (isLoading || !profile) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const p = profile as UserProfile;
  const canFollow =
    currentUserId && currentUserId !== userId && p.id !== currentUserId;

  return (
    <View style={styles.container}>
      <FlatList
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <Image
                source={{ uri: p.picture }}
                style={styles.avatar}
              />
              <Text style={styles.name}>{p.name}</Text>
              {p.username ? (
                <Text style={styles.username}>@{p.username}</Text>
              ) : null}
              {p.bio ? (
                <Text style={styles.bio} numberOfLines={3}>
                  {p.bio}
                </Text>
              ) : null}
              <View style={styles.roleChip}>
                <Text style={styles.roleText}>{p.role}</Text>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{p.storyCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Stories</Text>
                </View>
                <TouchableOpacity
                  style={styles.statItem}
                  onPress={handleFollowersPress}
                >
                  <Text style={styles.statValue}>{p.followerCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Followers</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.statItem}
                  onPress={handleFollowingPress}
                >
                  <Text style={styles.statValue}>{p.followingCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Following</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.actionsRow}>
                {canFollow && (
                  <TouchableOpacity
                    style={[
                      styles.followButton,
                      isFollowing && styles.unfollowButton,
                    ]}
                    onPress={handleFollowToggle}
                    disabled={
                      followMutation.isPending || unfollowMutation.isPending
                    }
                  >
                    <Text
                      style={[
                        styles.followButtonText,
                        isFollowing && styles.unfollowButtonText,
                      ]}
                    >
                      {isFollowing ? 'Unfollow' : 'Follow'}
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.messageButton}
                  onPress={handleMessage}
                >
                  <Ionicons name="chatbubble-outline" size={20} color={colors.text} />
                  <Text style={styles.messageButtonText}>Message</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Stories</Text>
          </>
        }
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
        ListEmptyComponent={
          <EmptyState
            icon="book-outline"
            title="No stories yet"
            message="This author hasn't published any stories."
          />
        }
      />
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
    alignItems: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.md,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    marginBottom: spacing.md,
    backgroundColor: colors.surfaceVariant,
  },
  name: {
    ...fonts.title,
    marginBottom: spacing.xs,
  },
  username: {
    ...fonts.caption,
    marginBottom: spacing.sm,
  },
  bio: {
    ...fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  roleChip: {
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  roleText: {
    ...fonts.caption,
    fontSize: 11,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    gap: spacing.lg,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    ...fonts.subtitle,
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...fonts.caption,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  followButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  unfollowButton: {
    backgroundColor: colors.surfaceVariant,
  },
  followButtonText: {
    ...fonts.subtitle,
    fontSize: 14,
    color: colors.background,
  },
  unfollowButtonText: {
    color: colors.text,
  },
  messageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  messageButtonText: {
    ...fonts.body,
    fontSize: 14,
  },
  sectionTitle: {
    ...fonts.subtitle,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  cardWrapper: {
    marginBottom: spacing.md,
  },
});
