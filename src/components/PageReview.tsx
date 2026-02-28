import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../constants/theme';

export interface PageItem {
  pageNumber?: number;
  text?: string;
  illustrationUrl?: string;
  imageDescription?: string;
  [key: string]: unknown;
}

export interface CoverItem {
  illustrationUrl?: string;
  title?: string;
  [key: string]: unknown;
}

export interface PageReviewProps {
  pages: PageItem[];
  cover: CoverItem | null;
  onApprovePage: (idx: number) => void;
  onApproveCover: () => void;
  onRegeneratePage: (idx: number) => void;
  onRegenerateCover: () => void;
  approvedPages: Set<number>;
  coverApproved: boolean;
}

type Tab = 'pages' | 'cover';

export function PageReview({
  pages,
  cover,
  onApprovePage,
  onApproveCover,
  onRegeneratePage,
  onRegenerateCover,
  approvedPages,
  coverApproved,
}: PageReviewProps) {
  const [activeTab, setActiveTab] = useState<Tab>('pages');

  const coverUrl = cover?.illustrationUrl;

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'pages' && styles.tabActive]}
          onPress={() => setActiveTab('pages')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'pages' && styles.tabTextActive,
            ]}
          >
            Pages
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'cover' && styles.tabActive]}
          onPress={() => setActiveTab('cover')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'cover' && styles.tabTextActive,
            ]}
          >
            Cover
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'pages' ? (
        <FlatList
          data={pages}
          keyExtractor={(_, idx) => String(idx)}
          contentContainerStyle={styles.listContent}
          renderItem={({ item, index }) => (
            <View style={styles.pageCard}>
              {item.illustrationUrl ? (
                <Image
                  source={{ uri: item.illustrationUrl }}
                  style={styles.pageImage}
                  contentFit="cover"
                />
              ) : (
                <View style={[styles.pageImage, styles.imagePlaceholder]}>
                  <Ionicons
                    name="image-outline"
                    size={48}
                    color={colors.textSecondary}
                  />
                </View>
              )}
              {item.text ? (
                <Text style={styles.pageText} numberOfLines={3}>
                  {item.text}
                </Text>
              ) : null}
              <View style={styles.pageActions}>
                {approvedPages.has(index) ? (
                  <View style={styles.approvedBadge}>
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={colors.success}
                    />
                    <Text style={styles.approvedText}>Approved</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.approveButton}
                    onPress={() => onApprovePage(index)}
                  >
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={20}
                      color={colors.success}
                    />
                    <Text style={styles.buttonText}>Approve</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.regenerateButton}
                  onPress={() => onRegeneratePage(index)}
                >
                  <Ionicons name="refresh-outline" size={18} color={colors.primary} />
                  <Text style={[styles.buttonText, styles.regenerateText]}>
                    Regenerate
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No pages to review yet.</Text>
            </View>
          }
        />
      ) : (
        <View style={styles.coverTab}>
          {coverUrl ? (
            <View style={styles.coverCard}>
              <Image
                source={{ uri: coverUrl }}
                style={styles.coverImage}
                contentFit="cover"
              />
              {cover?.title ? (
                <Text style={styles.coverTitle}>{cover.title}</Text>
              ) : null}
              <View style={styles.coverActions}>
                {coverApproved ? (
                  <View style={styles.approvedBadge}>
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={colors.success}
                    />
                    <Text style={styles.approvedText}>Approved</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.approveButton}
                    onPress={onApproveCover}
                  >
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={20}
                      color={colors.success}
                    />
                    <Text style={styles.buttonText}>Approve</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.regenerateButton}
                  onPress={onRegenerateCover}
                >
                  <Ionicons name="refresh-outline" size={18} color={colors.primary} />
                  <Text style={[styles.buttonText, styles.regenerateText]}>
                    Regenerate
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>Cover not generated yet.</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderRadius: 12,
    padding: spacing.xs,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    ...fonts.body,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.background,
    fontWeight: '600',
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  pageCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  pageImage: {
    width: '100%',
    height: 180,
  },
  imagePlaceholder: {
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageText: {
    ...fonts.body,
    padding: spacing.md,
  },
  pageActions: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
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
  },
  buttonText: {
    ...fonts.body,
    fontSize: 14,
  },
  regenerateText: {
    color: colors.primary,
  },
  coverTab: {
    flex: 1,
    padding: spacing.md,
  },
  coverCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    alignItems: 'center',
  },
  coverImage: {
    width: '100%',
    height: 240,
  },
  coverTitle: {
    ...fonts.subtitle,
    padding: spacing.md,
  },
  coverActions: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    width: '100%',
    gap: spacing.md,
  },
  empty: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    ...fonts.body,
    color: colors.textSecondary,
  },
});
