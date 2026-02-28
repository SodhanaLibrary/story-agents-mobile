import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { colors, fonts, spacing } from '../../constants/theme';
import { fetchWithAuth } from '../../services/api';
import { EmptyState } from '../../components/EmptyState';

interface Org {
  id: number;
  name: string;
  description?: string;
  memberCount?: number;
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

async function fetchOrgs(): Promise<Org[]> {
  const res = await fetchWithAuth('/api/v1/orgs');
  const data = await parseJsonResponse<{ orgs?: Org[] }>(res);
  return data.orgs ?? [];
}

async function createOrg(name: string, description?: string): Promise<Org> {
  const res = await fetchWithAuth('/api/v1/orgs', {
    method: 'POST',
    body: JSON.stringify({ name, description }),
  });
  const data = await parseJsonResponse<Org | { org: Org }>(res);
  return (data as { org?: Org }).org ?? (data as Org);
}

export function TeamsScreen() {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createDescription, setCreateDescription] = useState('');

  const { data: orgs = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['orgs'],
    queryFn: fetchOrgs,
  });

  const createMutation = useMutation({
    mutationFn: () => createOrg(createName.trim(), createDescription.trim() || undefined),
    onSuccess: (newOrg) => {
      queryClient.invalidateQueries({ queryKey: ['orgs'] });
      setCreateModalVisible(false);
      setCreateName('');
      setCreateDescription('');
      (navigation as any).navigate('TeamDetail', { orgId: newOrg.id });
    },
    onError: (err) => {
      Alert.alert('Error', (err as Error).message);
    },
  });

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleOrgPress = useCallback(
    (org: Org) => {
      (navigation as any).navigate('TeamDetail', { orgId: org.id });
    },
    [navigation]
  );

  const handleCreateTeam = useCallback(() => {
    if (!createName.trim()) {
      Alert.alert('Error', 'Enter a team name.');
      return;
    }
    createMutation.mutate();
  }, [createName, createMutation]);

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.createButton}
        onPress={() => setCreateModalVisible(true)}
      >
        <Text style={styles.createButtonText}>Create Team</Text>
      </TouchableOpacity>

      {orgs.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No teams yet"
          message="Create a team to collaborate with others."
          actionLabel="Create Team"
          onAction={() => setCreateModalVisible(true)}
        />
      ) : (
        <FlatList
          data={orgs as Org[]}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.orgCard}
              onPress={() => handleOrgPress(item)}
              activeOpacity={0.8}
            >
              <Text style={styles.orgName}>{item.name}</Text>
              {item.description ? (
                <Text style={styles.orgDescription} numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}
              <Text style={styles.orgMeta}>
                {item.memberCount ?? 0} members • {item.role ?? 'member'}
              </Text>
            </TouchableOpacity>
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
      )}

      <Modal
        visible={createModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create Team</Text>
            <TextInput
              style={styles.input}
              placeholder="Team name"
              placeholderTextColor={colors.textSecondary}
              value={createName}
              onChangeText={setCreateName}
            />
            <TextInput
              style={[styles.input, styles.descriptionInput]}
              placeholder="Description (optional)"
              placeholderTextColor={colors.textSecondary}
              value={createDescription}
              onChangeText={setCreateDescription}
              multiline
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setCreateModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.createSubmitButton}
                onPress={handleCreateTeam}
                disabled={createMutation.isPending || !createName.trim()}
              >
                <Text style={styles.createSubmitText}>
                  {createMutation.isPending ? 'Creating...' : 'Create'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  createButton: {
    margin: spacing.md,
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  createButtonText: {
    ...fonts.subtitle,
    color: colors.background,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  orgCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  orgName: {
    ...fonts.subtitle,
    marginBottom: spacing.xs,
  },
  orgDescription: {
    ...fonts.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  orgMeta: {
    ...fonts.caption,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: {
    ...fonts.title,
    marginBottom: spacing.md,
  },
  input: {
    ...fonts.body,
    backgroundColor: colors.surfaceVariant,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  descriptionInput: {
    minHeight: 60,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  cancelButton: {
    flex: 1,
    padding: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.surfaceVariant,
    borderRadius: 8,
  },
  cancelButtonText: {
    ...fonts.body,
  },
  createSubmitButton: {
    flex: 1,
    padding: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  createSubmitText: {
    ...fonts.subtitle,
    color: colors.background,
  },
});
