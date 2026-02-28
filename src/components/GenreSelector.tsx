import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { colors, fonts, spacing } from '../constants/theme';
import { STORY_GENRES } from '../constants/genres';

export interface GenreSelectorProps {
  value: string;
  onChange: (genre: string) => void;
}

export function GenreSelector({ value, onChange }: GenreSelectorProps) {
  const genres = ['', ...STORY_GENRES];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
      style={styles.scroll}
    >
      {genres.map((genre) => {
        const label = genre || 'All';
        const isSelected = value === genre;
        return (
          <TouchableOpacity
            key={genre || '__all__'}
            style={[styles.chip, isSelected && styles.chipSelected]}
            onPress={() => onChange(genre)}
            activeOpacity={0.8}
          >
            <Text
              style={[styles.chipText, isSelected && styles.chipTextSelected]}
              numberOfLines={1}
            >
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chip: {
    marginRight: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...fonts.body,
    color: colors.text,
  },
  chipTextSelected: {
    color: colors.background,
    fontWeight: '600',
  },
});
