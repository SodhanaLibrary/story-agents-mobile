import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Modal,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../constants/theme';
import type { Character } from '../types';

export interface AvatarReviewProps {
  characters: Character[];
  onApprove: (name: string) => void;
  onRegenerate: (name: string, description?: string) => void;
  onGenerate?: (name: string) => void;
  approvedNames: Set<string>;
  regenerating: Set<string>;
}

export function AvatarReview({
  characters,
  onApprove,
  onRegenerate,
  onGenerate,
  approvedNames,
  regenerating,
}: AvatarReviewProps) {
  const [regenerateModal, setRegenerateModal] = useState<{
    name: string;
    description: string;
  } | null>(null);

  const handleRegeneratePress = useCallback((name: string) => {
    const char = characters.find((c) => c.name === name);
    setRegenerateModal({
      name,
      description: char?.description ?? '',
    });
  }, [characters]);

  const handleRegenerateSubmit = useCallback(() => {
    if (!regenerateModal) return;
    onRegenerate(regenerateModal.name, regenerateModal.description || undefined);
    setRegenerateModal(null);
  }, [regenerateModal, onRegenerate]);

  const renderItem = ({ item }: { item: Character }) => {
    const isApproved = approvedNames.has(item.name);
    const isRegenerating = regenerating.has(item.name);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          {item.avatarUrl ? (
            <Image
              source={{ uri: item.avatarUrl }}
              style={styles.avatar}
              contentFit="cover"
            />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Ionicons
                name="person-outline"
                size={40}
                color={colors.textSecondary}
              />
            </View>
          )}
          <View style={styles.info}>
            <Text style={styles.name}>{item.name}</Text>
            {item.role ? (
              <Text style={styles.role}>{item.role}</Text>
            ) : null}
            {item.description ? (
              <Text style={styles.description} numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={styles.actions}>
          {!item.avatarUrl && onGenerate ? (
            <TouchableOpacity
              style={styles.regenerateButton}
              onPress={() => onGenerate(item.name)}
              disabled={isRegenerating}
            >
              {isRegenerating ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
                  <Ionicons name="sparkles-outline" size={18} color={colors.primary} />
                  <Text style={[styles.buttonText, styles.regenerateButtonText]}>
                    Generate
                  </Text>
                </>
              )}
            </TouchableOpacity>
          ) : isApproved ? (
            <View style={styles.approvedBadge}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              <Text style={styles.approvedText}>Approved</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.approveButton}
              onPress={() => onApprove(item.name)}
              disabled={isRegenerating}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color={colors.success} />
              <Text style={styles.buttonText}>Approve</Text>
            </TouchableOpacity>
          )}
          {item.avatarUrl ? (
          <TouchableOpacity
            style={styles.regenerateButton}
            onPress={() => handleRegeneratePress(item.name)}
            disabled={isRegenerating}
          >
            {isRegenerating ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <>
                <Ionicons name="refresh-outline" size={18} color={colors.primary} />
                <Text style={[styles.buttonText, styles.regenerateButtonText]}>
                  Regenerate
                </Text>
              </>
            )}
          </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <>
      <FlatList
        data={characters}
        keyExtractor={(item) => item.name}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No characters to review yet.</Text>
            <Text style={styles.emptySubtext}>
              Character extraction may still be in progress...
            </Text>
          </View>
        }
      />

      <Modal
        visible={!!regenerateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setRegenerateModal(null)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setRegenerateModal(null)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalContent}
          >
            <Pressable onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalInner}>
                <Text style={styles.modalTitle}>Regenerate Avatar</Text>
                <Text style={styles.modalSubtitle}>
                  Optional: Add a custom description to guide the regeneration
                </Text>
                <TextInput
                  style={styles.modalInput}
                  value={regenerateModal?.description ?? ''}
                  onChangeText={(text) =>
                    setRegenerateModal((p) =>
                      p ? { ...p, description: text } : null
                    )
                  }
                  placeholder="Custom description (optional)"
                  placeholderTextColor={colors.textSecondary}
                  multiline
                  numberOfLines={3}
                />
                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.modalCancel}
                    onPress={() => setRegenerateModal(null)}
                  >
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalSubmit}
                    onPress={handleRegenerateSubmit}
                  >
                    <Text style={styles.modalSubmitText}>Regenerate</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  avatarPlaceholder: {
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    marginLeft: spacing.md,
  },
  name: {
    ...fonts.subtitle,
    marginBottom: spacing.xs,
  },
  role: {
    ...fonts.caption,
    marginBottom: spacing.xs,
  },
  description: {
    ...fonts.body,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  approveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  approvedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  approvedText: {
    ...fonts.caption,
    color: colors.success,
  },
  regenerateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  regenerateButtonText: {
    color: colors.primary,
  },
  buttonText: {
    ...fonts.body,
    fontSize: 14,
  },
  empty: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    ...fonts.body,
    color: colors.textSecondary,
  },
  emptySubtext: {
    ...fonts.caption,
    marginTop: spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
  },
  modalInner: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: {
    ...fonts.title,
    marginBottom: spacing.sm,
  },
  modalSubtitle: {
    ...fonts.caption,
    marginBottom: spacing.md,
  },
  modalInput: {
    ...fonts.body,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.lg,
    color: colors.text,
    minHeight: 80,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.md,
  },
  modalCancel: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  modalCancelText: {
    ...fonts.body,
    color: colors.textSecondary,
  },
  modalSubmit: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
  },
  modalSubmitText: {
    ...fonts.subtitle,
    color: colors.background,
  },
});
