import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { colors, fonts, spacing } from '../../constants/theme';

export function VerifyEmailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const token = (route.params as { token?: string })?.token ?? '';
  const { verifyEmail } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current || !token) {
      if (!token) {
        setStatus('error');
        setErrorMsg('No verification token provided');
      }
      return;
    }
    hasRun.current = true;

    verifyEmail(token)
      .then(() => setStatus('success'))
      .catch((err) => {
        setStatus('error');
        setErrorMsg(err instanceof Error ? err.message : 'Verification failed');
      });
  }, [token, verifyEmail]);

  if (status === 'loading') {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Verifying your email...</Text>
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.errorTitle}>Verification Failed</Text>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.successTitle}>Email Verified!</Text>
        <Text style={styles.successText}>
          Your account has been verified. You can now sign in.
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => (navigation as any).navigate('Login')}
        >
          <Text style={styles.buttonText}>Sign In</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  loadingText: {
    ...fonts.body,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  successTitle: {
    ...fonts.title,
    color: colors.success,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  successText: {
    ...fonts.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  errorTitle: {
    ...fonts.title,
    color: colors.error,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  errorText: {
    ...fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: spacing.md,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.md,
  },
  buttonText: {
    ...fonts.subtitle,
    color: colors.background,
  },
});
