import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { colors, fonts, spacing } from '../../constants/theme';
import { fetchWithAuth } from '../../services/api';

type RouteParams = { orgId?: number; teamId?: number };

interface OrgMember {
  id: number;
  name: string;
  email?: string;
  picture?: string;
  role: string;
}

interface OrgDetail {
  id: number;
  name: string;
  description?: string;
  members?: OrgMember[];
  role?: string;
}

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

async function fetchOrg(orgId: number): Promise<OrgDetail> {
  const res = await fetchWithAuth(`/api/v1/orgs/${orgId}`);
  return parseJsonResponse<OrgDetail>(res);
}

async function leaveOrg(orgId: number): Promise<void> {
  await fetchWithAuth(`/api/v1/orgs/${orgId}/leave`, { method: 'POST' });
}

async function removeMember(orgId: number, userId: number): Promise<void> {
  await fetchWithAuth(`/api/v1/orgs/${orgId}/members/${userId}`, {
    method: 'DELETE',
  });
}

export function TeamDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const params = route.params as RouteParams;
  const orgId = params?.orgId ?? params?.teamId;

  const [searchQuery, setSearchQuery] = useState('');

  const { data: org, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['orgs', orgId],
    queryFn: () => fetchOrg(orgId!),
    enabled: !!orgId,
  });

  const leaveMutation = useMutation({
    mutationFn: () => leaveOrg(orgId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs'] });
      (navigation as any).goBack();
    },
    onError: (err) => {
      Alert.alert('Error', (err as Error).message);
    },
  });

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleLeave = useCallback(() => {
    Alert.alert(
      'Leave team',
      'Are you sure you want to leave this team?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: () => leaveMutation.mutate(),
        },
      ]
    );
  }, [leaveMutation]);

  const handleRemoveMember = useCallback(
    (member: OrgMember) => {
      Alert.alert(
        'Remove member',
        `Remove ${member.name} from the team?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: async () => {
              try {
                await removeMember(orgId!, member.id);
                queryClient.invalidateQueries({ queryKey: ['orgs', orgId] });
              } catch (err) {
                Alert.alert('Error', (err as Error).message);
              }
            },
          },
        ]
      );
    },
    [orgId, queryClient]
  );

  const canManage = org?.role === 'owner' || org?.role === 'admin';

  if (!orgId) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Invalid team</Text>
      </View>
    );
  }

  if (isLoading || !org) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const members = (org.members ?? []) as OrgMember[];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.orgName}>{org.name}</Text>
        {org.description ? (
          <Text style={styles.orgDescription}>{org.description}</Text>
        ) : null}
      </View>

      <View style={styles.searchRow}>
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search members..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <Text style={styles.sectionTitle}>Members</Text>
      <FlatList
        data={members.filter((m) =>
          m.name.toLowerCase().includes(searchQuery.toLowerCase())
        )}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.memberCard}>
            <Image
              source={{ uri: item.picture }}
              style={styles.avatar}
            />
            <View style={styles.memberInfo}>
              <Text style={styles.memberName}>{item.name}</Text>
              <View style={styles.roleBadge}>
                <Text style={styles.roleText}>{item.role}</Text>
              </View>
            </View>
            {canManage && item.role !== 'owner' && (
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => handleRemoveMember(item)}
              >
                <Ionicons name="trash-outline" size={18} color={colors.error} />
              </TouchableOpacity>
            )}
          </View>
        )}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && !isLoading}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      />

      <TouchableOpacity
        style={styles.leaveButton}
        onPress={handleLeave}
        disabled={leaveMutation.isPending}
      >
        <Text style={styles.leaveButtonText}>
          {leaveMutation.isPending ? 'Leaving...' : 'Leave team'}
        </Text>
      </TouchableOpacity>
    </View>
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
  header: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  orgName: {
    ...fonts.title,
    marginBottom: spacing.xs,
  },
  orgDescription: {
    ...fonts.body,
    color: colors.textSecondary,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...fonts.body,
    paddingVertical: spacing.sm,
  },
  sectionTitle: {
    ...fonts.subtitle,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: spacing.md,
    backgroundColor: colors.surfaceVariant,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    ...fonts.body,
    marginBottom: spacing.xs,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roleText: {
    ...fonts.caption,
    fontSize: 10,
  },
  removeButton: {
    padding: spacing.sm,
  },
  leaveButton: {
    margin: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.error,
    borderRadius: 8,
    alignItems: 'center',
  },
  leaveButtonText: {
    ...fonts.body,
    color: colors.text,
  },
});
