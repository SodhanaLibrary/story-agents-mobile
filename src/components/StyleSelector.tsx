import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../constants/theme';

export interface ArtStyle {
  key: string;
  name?: string;
  label?: string;
  sampleImageUrl?: string;
  [key: string]: unknown;
}

export interface StyleSelectorProps {
  styles: ArtStyle[];
  selected: string | null;
  onSelect: (key: string) => void;
  recommendation?: string | null;
  loading?: boolean;
}

function StyleCard({
  style: artStyle,
  isSelected,
  isRecommended,
  onPress,
}: {
  style: ArtStyle;
  isSelected: boolean;
  isRecommended: boolean;
  onPress: () => void;
}) {
  const name = artStyle.name ?? artStyle.label ?? artStyle.key ?? 'Unknown';
  const imageUrl = artStyle.sampleImageUrl;

  return (
    <TouchableOpacity
      style={[styles.card, isSelected && styles.cardSelected]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View style={styles.imageContainer}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            contentFit="cover"
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Ionicons
              name="image-outline"
              size={32}
              color={colors.textSecondary}
            />
          </View>
        )}
        {isRecommended ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>AI Recommended</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.name} numberOfLines={2}>
        {name}
      </Text>
    </TouchableOpacity>
  );
}

function SkeletonCard() {
  return (
    <View style={[styles.card, styles.skeletonCard]}>
      <View style={[styles.image, styles.skeleton]} />
      <View style={[styles.skeleton, styles.skeletonText]} />
    </View>
  );
}

export function StyleSelector({
  styles: artStyles,
  selected,
  onSelect,
  recommendation = null,
  loading = false,
}: StyleSelectorProps) {
  if (loading) {
    return (
      <View style={styles.skeletonGrid}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={styles.skeletonItem}>
            <SkeletonCard />
          </View>
        ))}
      </View>
    );
  }

  return (
    <FlatList
      data={artStyles}
      keyExtractor={(item) => String(item.key)}
      numColumns={2}
      columnWrapperStyle={styles.row}
      contentContainerStyle={styles.listContent}
      renderItem={({ item }) => (
        <View style={styles.gridItem}>
          <StyleCard
            style={item}
            isSelected={selected === item.key}
            isRecommended={recommendation === item.key}
            onPress={() => onSelect(item.key)}
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing.md,
  },
  skeletonItem: {
    width: '50%',
    padding: spacing.sm,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  gridItem: {
    flex: 1,
    marginHorizontal: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  cardSelected: {
    borderColor: colors.primary,
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: '100%',
    aspectRatio: 1,
  },
  imagePlaceholder: {
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  badgeText: {
    ...fonts.caption,
    color: colors.background,
    fontWeight: '600',
    fontSize: 10,
  },
  name: {
    ...fonts.body,
    padding: spacing.sm,
    color: colors.text,
  },
  skeletonCard: {
    borderColor: colors.border,
  },
  skeleton: {
    backgroundColor: colors.surfaceVariant,
  },
  skeletonText: {
    height: 16,
    margin: spacing.sm,
    borderRadius: 4,
  },
});
