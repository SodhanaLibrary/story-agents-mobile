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
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { colors, fonts, spacing } from '../../constants/theme';
import type { Conversation } from '../../types';
import { fetchWithAuth } from '../../services/api';
import { EmptyState } from '../../components/EmptyState';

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

async function fetchConversations(): Promise<Conversation[]> {
  const res = await fetchWithAuth('/api/v1/messages/conversations');
  const data = await parseJsonResponse<{ conversations?: Conversation[] }>(res);
  return data.conversations ?? [];
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  if (days === 1) return 'Yesterday';
  if (days < 7) return date.toLocaleDateString([], { weekday: 'short' });
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function MessagesScreen() {
  const navigation = useNavigation();

  const { data: conversations = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['messages', 'conversations'],
    queryFn: fetchConversations,
  });

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleConversationPress = useCallback(
    (conv: Conversation) => {
      (navigation as any).navigate('Chat', {
        userId: conv.userId,
        name: conv.name,
      });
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

  if (conversations.length === 0) {
    return (
      <EmptyState
        icon="chatbubbles-outline"
        title="No messages yet"
        message="Start a conversation by messaging another user."
      />
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={conversations}
        keyExtractor={(item) => String(item.userId)}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.conversationCard}
            onPress={() => handleConversationPress(item)}
            activeOpacity={0.8}
          >
            <Image
              source={{ uri: item.picture }}
              style={styles.avatar}
            />
            <View style={styles.conversationContent}>
              <View style={styles.conversationHeader}>
                <Text style={styles.name} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.time}>
                  {formatTime(item.lastMessageAt)}
                </Text>
              </View>
              <View style={styles.previewRow}>
                <Text style={styles.preview} numberOfLines={1}>
                  {item.lastMessage || 'No messages'}
                </Text>
                {item.unreadCount > 0 ? (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText}>
                      {item.unreadCount > 99 ? '99+' : item.unreadCount}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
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
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  conversationCard: {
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
  conversationContent: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  name: {
    ...fonts.subtitle,
    flex: 1,
  },
  time: {
    ...fonts.caption,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  preview: {
    ...fonts.caption,
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 20,
    alignItems: 'center',
  },
  unreadText: {
    ...fonts.caption,
    fontSize: 10,
    color: colors.background,
    fontWeight: '600',
  },
});
