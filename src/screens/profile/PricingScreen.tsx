import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { colors, fonts, spacing } from '../../constants/theme';
import type { PlanStatus } from '../../types';
import { useAuth } from '../../context/AuthContext';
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

async function fetchPlanStatus(): Promise<PlanStatus> {
  const res = await fetchWithAuth('/api/v1/plans/status');
  return parseJsonResponse<PlanStatus>(res);
}

function formatPrice(cents: number, currency: string): string {
  const amount = (cents / 100).toFixed(2);
  const symbol = currency === 'USD' ? '$' : currency;
  return `${symbol}${amount}`;
}

export function PricingScreen() {
  const { isPro } = useAuth();

  const { data: planStatus, isLoading } = useQuery({
    queryKey: ['plans', 'status'],
    queryFn: fetchPlanStatus,
  });

  const handleUpgrade = () => {
    Alert.alert(
      'Upgrade to Pro',
      'Payment is available on the web. Visit epicwoven.com to upgrade.',
      [{ text: 'OK' }]
    );
  };

  if (isLoading || !planStatus) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const freeUsagePercent =
    planStatus.freeTokensLimit > 0
      ? Math.min(100, (planStatus.freeTokensUsed / planStatus.freeTokensLimit) * 100)
      : 0;
  const proPrice = formatPrice(planStatus.proPriceCents, planStatus.proCurrency);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View
        style={[
          styles.planCard,
          planStatus.plan === 'free' && styles.planCardCurrent,
        ]}
      >
        <View style={styles.planHeader}>
          <Text style={styles.planName}>Free</Text>
          <Text style={styles.planPrice}>$0</Text>
          {planStatus.plan === 'free' && (
            <View style={styles.currentBadge}>
              <Text style={styles.currentBadgeText}>Current</Text>
            </View>
          )}
        </View>
        <Text style={styles.planDetail}>
          1M tokens once • Limited features
        </Text>
        <View style={styles.usageSection}>
          <View style={styles.usageHeader}>
            <Text style={styles.usageLabel}>Usage</Text>
            <Text style={styles.usageValue}>
              {planStatus.freeTokensUsed.toLocaleString()} /{' '}
              {planStatus.freeTokensLimit.toLocaleString()} tokens
            </Text>
          </View>
          <View style={styles.usageBar}>
            <View
              style={[styles.usageFill, { width: `${freeUsagePercent}%` }]}
            />
          </View>
        </View>
      </View>

      <View
        style={[
          styles.planCard,
          planStatus.plan === 'pro' && styles.planCardCurrent,
        ]}
      >
        <View style={styles.planHeader}>
          <Text style={styles.planName}>Pro</Text>
          <Text style={styles.planPrice}>{proPrice}/month</Text>
          {planStatus.plan === 'pro' && (
            <View style={styles.currentBadge}>
              <Text style={styles.currentBadgeText}>Current</Text>
            </View>
          )}
        </View>
        <Text style={styles.planDetail}>
          Unlimited tokens • Full access
        </Text>
        {planStatus.plan !== 'pro' && (
          <TouchableOpacity style={styles.upgradeButton} onPress={handleUpgrade}>
            <Text style={styles.upgradeButtonText}>Upgrade to Pro</Text>
          </TouchableOpacity>
        )}
      </View>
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
    backgroundColor: colors.background,
  },
  planCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  planCardCurrent: {
    borderColor: colors.primary,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  planName: {
    ...fonts.title,
    flex: 1,
  },
  planPrice: {
    ...fonts.subtitle,
  },
  currentBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  currentBadgeText: {
    ...fonts.caption,
    color: colors.background,
    fontWeight: '600',
  },
  planDetail: {
    ...fonts.body,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  usageSection: {
    marginTop: spacing.sm,
  },
  usageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  usageLabel: {
    ...fonts.caption,
  },
  usageValue: {
    ...fonts.caption,
  },
  usageBar: {
    height: 6,
    backgroundColor: colors.surfaceVariant,
    borderRadius: 3,
    overflow: 'hidden',
  },
  usageFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  upgradeButton: {
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  upgradeButtonText: {
    ...fonts.subtitle,
    color: colors.background,
  },
});
