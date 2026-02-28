import React from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TextInputProps,
} from 'react-native';
import { colors, fonts, spacing } from '../constants/theme';

export interface StoryInputProps extends Omit<TextInputProps, 'value' | 'onChangeText'> {
  value: string;
  onChangeText: (text: string) => void;
  minLength?: number;
}

export function StoryInput({
  value,
  onChangeText,
  minLength = 100,
  ...rest
}: StoryInputProps) {
  const meetsMin = value.length >= minLength;

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder="Write your story here... (minimum 100 characters)"
        placeholderTextColor={colors.textSecondary}
        multiline
        textAlignVertical="top"
        {...rest}
      />
      <Text
        style={[
          styles.count,
          meetsMin ? styles.countValid : styles.countInvalid,
        ]}
      >
        {value.length} / {minLength}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  input: {
    ...fonts.body,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
    color: colors.text,
    minHeight: 180,
  },
  count: {
    ...fonts.caption,
    marginTop: spacing.sm,
    textAlign: 'right',
  },
  countValid: {
    color: colors.success,
  },
  countInvalid: {
    color: colors.textSecondary,
  },
});
