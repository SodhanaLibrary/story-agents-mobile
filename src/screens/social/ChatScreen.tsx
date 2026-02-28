import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { colors, fonts, spacing } from '../../constants/theme';
import type { Message } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { fetchWithAuth } from '../../services/api';

type RouteParams = { userId: number; name: string };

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

async function fetchMessages(userId: number): Promise<Message[]> {
  const res = await fetchWithAuth(`/api/v1/messages/with/${userId}`);
  const data = await parseJsonResponse<{ messages?: Message[] }>(res);
  return data.messages ?? [];
}

async function sendMessage(
  recipientId: number,
  content: string
): Promise<Message> {
  const res = await fetchWithAuth('/api/v1/messages', {
    method: 'POST',
    body: JSON.stringify({ recipientId, content }),
  });
  return parseJsonResponse<Message>(res);
}

async function markAsRead(userId: number): Promise<void> {
  await fetchWithAuth(`/api/v1/messages/with/${userId}/read`, {
    method: 'PATCH',
  });
}

function formatMessageTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ChatScreen() {
  const route = useRoute();
  const queryClient = useQueryClient();
  const { userId } = useAuth();
  const { userId: otherUserId, name } = (route.params as RouteParams) || {};
  const [inputText, setInputText] = useState('');

  const {
    data: messages = [],
    isLoading,
  } = useQuery({
    queryKey: ['messages', 'with', otherUserId],
    queryFn: () => fetchMessages(otherUserId ?? 0),
    enabled: !!otherUserId,
    refetchInterval: 5000,
  });

  const sendMutation = useMutation({
    mutationFn: (content: string) => sendMessage(otherUserId!, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', 'with', otherUserId] });
      queryClient.invalidateQueries({ queryKey: ['messages', 'conversations'] });
      setInputText('');
    },
  });

  useEffect(() => {
    if (otherUserId) {
      markAsRead(otherUserId).catch(console.error);
    }
  }, [otherUserId]);

  const handleSend = useCallback(() => {
    const content = inputText.trim();
    if (!content || !otherUserId || sendMutation.isPending) return;
    sendMutation.mutate(content);
  }, [inputText, otherUserId, sendMutation]);

  const renderMessage = useCallback(
    ({ item }: { item: Message }) => (
      <ChatMessageItem item={item} currentUserId={userId ?? 0} />
    ),
    [userId]
  );

  if (!otherUserId) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Invalid chat</Text>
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

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <FlatList
        data={[...messages].reverse()}
        keyExtractor={(item) => String(item.id)}
        inverted
        renderItem={renderMessage}
        contentContainerStyle={styles.listContent}
      />
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor={colors.textSecondary}
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={2000}
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            (!inputText.trim() || sendMutation.isPending) && styles.sendDisabled,
          ]}
          onPress={handleSend}
          disabled={!inputText.trim() || sendMutation.isPending}
        >
          <Text style={styles.sendText}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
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
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    ...fonts.body,
    backgroundColor: colors.surfaceVariant,
    borderRadius: 24,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 24,
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.5,
  },
  sendText: {
    ...fonts.subtitle,
    fontSize: 14,
    color: colors.background,
  },
  bubble: {
    maxWidth: '80%',
    padding: spacing.md,
    borderRadius: 16,
    marginHorizontal: spacing.md,
    marginVertical: spacing.xs,
  },
  bubbleOwn: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
  },
  bubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
  },
  bubbleText: {
    ...fonts.body,
    marginBottom: spacing.xs,
  },
  bubbleTime: {
    ...fonts.caption,
    fontSize: 10,
  },
  bubbleTimeOwn: {
    color: 'rgba(0,0,0,0.5)',
  },
  bubbleTimeOther: {
    color: colors.textSecondary,
  },
  listContent: {
    paddingVertical: spacing.md,
    paddingBottom: spacing.xl,
  },
});

function ChatMessageItem({
  item,
  currentUserId,
}: {
  item: Message;
  currentUserId: number;
}) {
  const isOwn = item.senderId === currentUserId;
  return (
    <View
      style={[
        styles.bubble,
        isOwn ? styles.bubbleOwn : styles.bubbleOther,
      ]}
    >
      <Text style={styles.bubbleText}>{item.content}</Text>
      <Text
        style={[
          styles.bubbleTime,
          isOwn ? styles.bubbleTimeOwn : styles.bubbleTimeOther,
        ]}
      >
        {formatMessageTime(item.createdAt)}
      </Text>
    </View>
  );
}
