import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { colors, fonts, spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useUserProfile } from '../../hooks/useUser';
import { fetchWithAuth } from '../../services/api';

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

export function AccountScreen() {
  const navigation = useNavigation();
  const {
    userId,
    emailVerified,
    changePassword,
    refreshUser,
  } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changeError, setChangeError] = useState<string | null>(null);
  const [changeSuccess, setChangeSuccess] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const { data: profile } = useUserProfile(userId ?? 0);
  const p = profile as { name?: string; email?: string; picture?: string };

  const handleVerifyEmail = useCallback(async () => {
    if (emailVerified) return;
    setVerifying(true);
    try {
      const res = await fetchWithAuth('/api/v1/auth/resend-verification', {
        method: 'POST',
      });
      await parseJsonResponse(res);
      Alert.alert('Verification sent', 'Check your email for the verification link.');
      refreshUser();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    } finally {
      setVerifying(false);
    }
  }, [emailVerified, refreshUser]);

  const handleChangePassword = useCallback(async () => {
    setChangeError(null);
    setChangeSuccess(false);
    if (!currentPassword.trim()) {
      setChangeError('Enter your current password.');
      return;
    }
    if (!newPassword.trim()) {
      setChangeError('Enter a new password.');
      return;
    }
    if (newPassword.length < 8) {
      setChangeError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setChangeError('New passwords do not match.');
      return;
    }
    try {
      await changePassword(currentPassword, newPassword);
      setChangeSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setChangeSuccess(false), 3000);
    } catch (err) {
      setChangeError((err as Error).message);
    }
  }, [currentPassword, newPassword, confirmPassword, changePassword]);

  const handleViewPublicProfile = useCallback(() => {
    if (userId) {
      (navigation as any).navigate('HomeTab', {
        screen: 'AuthorProfile',
        params: { userId },
      });
    }
  }, [navigation, userId]);

  if (!userId) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Sign in to access account settings.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profile</Text>
        <View style={styles.profileRow}>
          <Image
            source={{ uri: p?.picture }}
            style={styles.avatar}
          />
          <View style={styles.profileInfo}>
            <Text style={styles.label}>Name</Text>
            <Text style={styles.value}>{p?.name ?? '—'}</Text>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{p?.email ?? '—'}</Text>
            <View style={styles.verifiedRow}>
              <Text style={styles.value}>
                {emailVerified ? 'Verified' : 'Not verified'}
              </Text>
              {emailVerified ? (
                <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              ) : (
                <TouchableOpacity
                  style={styles.verifyButton}
                  onPress={handleVerifyEmail}
                  disabled={verifying}
                >
                  <Text style={styles.verifyButtonText}>
                    {verifying ? 'Sending...' : 'Verify Email'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Change Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Current password"
          placeholderTextColor={colors.textSecondary}
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="New password"
          placeholderTextColor={colors.textSecondary}
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Confirm new password"
          placeholderTextColor={colors.textSecondary}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoCapitalize="none"
        />
        {changeError ? (
          <Text style={styles.errorText}>{changeError}</Text>
        ) : null}
        {changeSuccess ? (
          <Text style={styles.successText}>Password updated successfully.</Text>
        ) : null}
        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleChangePassword}
        >
          <Text style={styles.submitButtonText}>Change Password</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.publicProfileButton}
        onPress={handleViewPublicProfile}
      >
        <Ionicons name="person-outline" size={20} color={colors.primary} />
        <Text style={styles.publicProfileText}>View Public Profile</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xl * 2,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...fonts.subtitle,
    marginBottom: spacing.md,
  },
  profileRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surfaceVariant,
  },
  profileInfo: {
    flex: 1,
  },
  label: {
    ...fonts.caption,
    marginBottom: spacing.xs,
  },
  value: {
    ...fonts.body,
    marginBottom: spacing.sm,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  verifyButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  verifyButtonText: {
    ...fonts.caption,
    color: colors.background,
  },
  input: {
    ...fonts.body,
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  errorText: {
    ...fonts.caption,
    color: colors.error,
    marginBottom: spacing.sm,
  },
  successText: {
    ...fonts.caption,
    color: colors.success,
    marginBottom: spacing.sm,
  },
  submitButton: {
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  submitButtonText: {
    ...fonts.subtitle,
    color: colors.background,
  },
  publicProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  publicProfileText: {
    ...fonts.body,
    color: colors.primary,
  },
});
