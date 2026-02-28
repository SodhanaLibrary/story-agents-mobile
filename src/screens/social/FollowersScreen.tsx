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
import { useRoute, useNavigation } from '@react-navigation/native';
import { colors, fonts, spacing } from '../../constants/theme';
import { useFollowers, useFollowing } from '../../hooks/useUser';
import { EmptyState } from '../../components/EmptyState';

type RouteParams = { userId: number; type: 'followers' | 'following' };

interface UserCard {
  id: number;
  name: string;
  username?: string;
  picture?: string;
}

export function FollowersScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { userId, type } = (route.params as RouteParams) || {};

  const followersQuery = useFollowers(userId ?? 0);
  const followingQuery = useFollowing(userId ?? 0);

  const query = type === 'followers' ? followersQuery : followingQuery;
  const { data: users = [], isLoading, isRefetching, refetch } = query;

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleUserPress = useCallback(
    (user: UserCard) => {
      (navigation as any).navigate('HomeTab', {
        screen: 'AuthorProfile',
        params: { userId: user.id },
      });
    },
    [navigation]
  );

  if (!userId || !type) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Invalid screen params</Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const title = type === 'followers' ? 'Followers' : 'Following';

  if ((users as UserCard[]).length === 0) {
    return (
      <EmptyState
        icon="people-outline"
        title={`No ${title.toLowerCase()} yet`}
        message={
          type === 'followers'
            ? 'This user has no followers.'
            : 'This user is not following anyone yet.'
        }
      />
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={users as UserCard[]}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.userCard}
            onPress={() => handleUserPress(item)}
            activeOpacity={0.8}
          >
            <Image
              source={{ uri: item.picture }}
              style={styles.avatar}
            />
            <View style={styles.userInfo}>
              <Text style={styles.name} numberOfLines={1}>
                {item.name}
              </Text>
              {item.username ? (
                <Text style={styles.username} numberOfLines={1}>
                  @{item.username}
                </Text>
              ) : null}
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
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
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: spacing.md,
    backgroundColor: colors.surfaceVariant,
  },
  userInfo: {
    flex: 1,
  },
  name: {
    ...fonts.subtitle,
    marginBottom: spacing.xs,
  },
  username: {
    ...fonts.caption,
  },
  chevron: {
    ...fonts.subtitle,
    fontSize: 24,
    color: colors.textSecondary,
  },
});
