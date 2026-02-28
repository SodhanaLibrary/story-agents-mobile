import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import {
  useOpenStory,
  useVoteOpenStory,
  useOpenStoryComments,
  useAddOpenStoryComment,
} from '../../hooks/useOpenStories';
import { colors, fonts, spacing } from '../../constants/theme';

type RouteParams = { storyId: string };

export function OpenStoryDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { storyId } = (route.params ?? {}) as RouteParams;

  const [commentText, setCommentText] = useState('');

  const { data: story, isLoading } = useOpenStory(storyId);
  const { data: comments = [], isLoading: commentsLoading } =
    useOpenStoryComments(storyId);
  const voteMutation = useVoteOpenStory();
  const addCommentMutation = useAddOpenStoryComment(storyId);

  const handleVote = useCallback(() => {
    if (!story) return;
    voteMutation.mutate({
      storyId: story.id,
      vote: !story.hasVoted,
    });
  }, [story, voteMutation]);

  const handleAddComment = useCallback(() => {
    const trimmed = commentText.trim();
    if (!trimmed || addCommentMutation.isPending) return;
    addCommentMutation.mutate(trimmed, {
      onSuccess: () => setCommentText(''),
    });
  }, [commentText, addCommentMutation]);

  if (isLoading || !story) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const images = story.images ?? [];
  const firstImage = images[0]?.image_url;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{story.title}</Text>
        <Text style={styles.author}>by {story.authorName}</Text>
        {story.genre ? (
          <View style={styles.genreChip}>
            <Text style={styles.genreText}>{story.genre}</Text>
          </View>
        ) : null}

        <View style={styles.statsRow}>
          <TouchableOpacity
            style={styles.voteButton}
            onPress={handleVote}
            disabled={voteMutation.isPending}
          >
            <Ionicons
              name={story.hasVoted ? 'thumbs-up' : 'thumbs-up-outline'}
              size={24}
              color={story.hasVoted ? colors.primary : colors.text}
            />
            <Text style={styles.statText}>{story.votes ?? 0} votes</Text>
          </TouchableOpacity>
          <View style={styles.statItem}>
            <Ionicons name="chatbubble-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.statText}>{story.commentCount ?? comments.length} comments</Text>
          </View>
        </View>

        {firstImage ? (
          <Image
            source={{ uri: firstImage }}
            style={styles.coverImage}
            contentFit="cover"
          />
        ) : null}

        <Text style={styles.storyText}>{story.story}</Text>

        <View style={styles.commentsSection}>
          <Text style={styles.sectionTitle}>Comments</Text>

          {commentsLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : comments.length === 0 ? (
            <Text style={styles.emptyComments}>No comments yet. Be the first!</Text>
          ) : (
            <FlatList
              data={comments}
              scrollEnabled={false}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <View style={styles.commentItem}>
                  <Text style={styles.commentAuthor}>
                    {item.authorName ?? `User ${item.userId}`}
                  </Text>
                  <Text style={styles.commentContent}>{item.content}</Text>
                  <Text style={styles.commentDate}>{item.createdAt}</Text>
                </View>
              )}
            />
          )}
        </View>
      </ScrollView>

      <View style={styles.commentInputRow}>
        <TextInput
          style={styles.commentInput}
          placeholder="Add a comment..."
          placeholderTextColor={colors.textSecondary}
          value={commentText}
          onChangeText={setCommentText}
          multiline
          maxLength={500}
          editable={!addCommentMutation.isPending}
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            (!commentText.trim() || addCommentMutation.isPending) && styles.sendButtonDisabled,
          ]}
          onPress={handleAddComment}
          disabled={!commentText.trim() || addCommentMutation.isPending}
        >
          <Ionicons name="send" size={20} color={colors.background} />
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl * 2,
  },
  title: {
    ...fonts.title,
    marginBottom: spacing.sm,
  },
  author: {
    ...fonts.caption,
    marginBottom: spacing.md,
  },
  genreChip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    marginBottom: spacing.lg,
  },
  genreText: {
    ...fonts.caption,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  voteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statText: {
    ...fonts.caption,
  },
  coverImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: spacing.lg,
  },
  storyText: {
    ...fonts.body,
    lineHeight: 24,
    marginBottom: spacing.xl,
  },
  commentsSection: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    ...fonts.subtitle,
    marginBottom: spacing.md,
  },
  emptyComments: {
    ...fonts.caption,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: spacing.md,
  },
  commentItem: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  commentAuthor: {
    ...fonts.subtitle,
    fontSize: 14,
    marginBottom: spacing.xs,
  },
  commentContent: {
    ...fonts.body,
    marginBottom: spacing.xs,
  },
  commentDate: {
    ...fonts.caption,
    fontSize: 11,
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  commentInput: {
    flex: 1,
    ...fonts.body,
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: colors.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
});
