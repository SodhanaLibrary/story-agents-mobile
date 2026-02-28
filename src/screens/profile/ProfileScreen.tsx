import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, fonts, spacing } from '../../constants/theme';
import type { UserProfile, Story } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  useUserProfile,
  useUserStories,
  useUpdateProfile,
} from '../../hooks/useUser';
import { StoryCard } from '../../components/StoryCard';
import { EmptyState } from '../../components/EmptyState';

export function ProfileScreen() {
  const navigation = useNavigation();
  const { userId, user, logout, emailVerified } = useAuth();
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editBio, setEditBio] = useState('');

  const { data: profile, isLoading, isRefetching, refetch } = useUserProfile(
    userId ?? 0
  );
  const { data: stories = [], refetch: refetchStories } = useUserStories(
    userId ?? 0,
    userId ?? undefined
  );
  const updateProfile = useUpdateProfile(userId ?? 0);

  const handleRefresh = useCallback(() => {
    refetch();
    refetchStories();
  }, [refetch, refetchStories]);

  const handleEditProfile = useCallback(() => {
    const p = profile as UserProfile;
    if (p) {
      setEditName(p.name ?? '');
      setEditUsername(p.username ?? '');
      setEditBio(p.bio ?? '');
      setEditModalVisible(true);
    }
  }, [profile]);

  const handleSaveProfile = useCallback(() => {
    updateProfile.mutate(
      { name: editName.trim(), username: editUsername.trim(), bio: editBio.trim() },
      {
        onSuccess: () => {
          setEditModalVisible(false);
        },
        onError: (err) => {
          Alert.alert('Error', (err as Error).message);
        },
      }
    );
  }, [editName, editUsername, editBio, updateProfile]);

  const handleStoryPress = useCallback(
    (story: Story) => {
      (navigation as any).navigate('StoryDetail', { storyId: String(story.id) });
    },
    [navigation]
  );

  const handleFollowersPress = useCallback(() => {
    if (!userId) return;
    (navigation as any).navigate('Followers', { userId, type: 'followers' });
  }, [navigation, userId]);

  const handleFollowingPress = useCallback(() => {
    if (!userId) return;
    (navigation as any).navigate('Followers', { userId, type: 'following' });
  }, [navigation, userId]);

  const handleLogout = useCallback(() => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: logout },
    ]);
  }, [logout]);

  if (!userId) {
    return (
      <View style={styles.centered}>
        <EmptyState
          icon="person-outline"
          title="Sign in"
          message="Sign in to view your profile, create stories, and more."
        />
        <View style={styles.authButtons}>
          <TouchableOpacity
            style={styles.signInButton}
            onPress={() => (navigation as any).navigate('Login')}
          >
            <Text style={styles.signInButtonText}>Sign In</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.signUpButton}
            onPress={() => (navigation as any).navigate('Signup')}
          >
            <Text style={styles.signUpButtonText}>Sign Up</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isLoading || !profile) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const p = profile as UserProfile;

  return (
    <View style={styles.container}>
      <FlatList
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <Image source={{ uri: p.picture }} style={styles.avatar} />
              <Text style={styles.name}>{p.name}</Text>
              {p.username ? (
                <Text style={styles.username}>@{p.username}</Text>
              ) : null}
              {p.bio ? (
                <Text style={styles.bio} numberOfLines={3}>
                  {p.bio}
                </Text>
              ) : null}
              <View style={styles.roleChip}>
                <Text style={styles.roleText}>{p.role}</Text>
              </View>
              {(p.email || user?.dbUser?.email || user?.email) && (
                <View style={styles.verifiedRow}>
                  <Text style={styles.email}>{p.email || user?.dbUser?.email || user?.email}</Text>
                  {emailVerified ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={colors.success}
                    />
                  ) : (
                    <Text style={styles.unverified}> (unverified)</Text>
                  )}
                </View>
              )}

              <View style={styles.statsRow}>
                <TouchableOpacity style={styles.statItem}>
                  <Text style={styles.statValue}>{p.storyCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Stories</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.statItem}
                  onPress={handleFollowersPress}
                >
                  <Text style={styles.statValue}>{p.followerCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Followers</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.statItem}
                  onPress={handleFollowingPress}
                >
                  <Text style={styles.statValue}>{p.followingCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Following</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.editButton}
                onPress={handleEditProfile}
              >
                <Text style={styles.editButtonText}>Edit Profile</Text>
              </TouchableOpacity>

              <View style={styles.menuRow}>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => (navigation as any).navigate('Account')}
                >
                  <Ionicons name="settings-outline" size={20} color={colors.text} />
                  <Text style={styles.menuItemText}>Account Settings</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => (navigation as any).navigate('Pricing')}
                >
                  <Ionicons name="card-outline" size={20} color={colors.text} />
                  <Text style={styles.menuItemText}>Pricing</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => (navigation as any).navigate('Teams')}
                >
                  <Ionicons name="people-outline" size={20} color={colors.text} />
                  <Text style={styles.menuItemText}>Teams</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => (navigation as any).navigate('Messages')}
                >
                  <Ionicons name="chatbubbles-outline" size={20} color={colors.text} />
                  <Text style={styles.menuItemText}>Messages</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.sectionTitle}>My Stories</Text>
          </>
        }
        data={stories as Story[]}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.cardWrapper}>
            <StoryCard story={item} onPress={() => handleStoryPress(item)} />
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
        ListEmptyComponent={
          <EmptyState
            icon="book-outline"
            title="No stories yet"
            message="Your published stories will appear here."
          />
        }
        ListFooterComponent={
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color={colors.error} />
            <Text style={styles.logoutText}>Log out</Text>
          </TouchableOpacity>
        }
      />

      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <TextInput
              style={styles.input}
              placeholder="Name"
              placeholderTextColor={colors.textSecondary}
              value={editName}
              onChangeText={setEditName}
              autoCapitalize="words"
            />
            <TextInput
              style={styles.input}
              placeholder="Username"
              placeholderTextColor={colors.textSecondary}
              value={editUsername}
              onChangeText={setEditUsername}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TextInput
              style={[styles.input, styles.bioInput]}
              placeholder="Bio"
              placeholderTextColor={colors.textSecondary}
              value={editBio}
              onChangeText={setEditBio}
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveProfile}
                disabled={updateProfile.isPending}
              >
                <Text style={styles.saveButtonText}>
                  {updateProfile.isPending ? 'Saving...' : 'Save'}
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
  authButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  signInButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
  },
  signInButtonText: {
    ...fonts.subtitle,
    color: colors.background,
  },
  signUpButton: {
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  signUpButtonText: {
    ...fonts.subtitle,
    color: colors.text,
  },
  header: {
    alignItems: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.md,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    marginBottom: spacing.md,
    backgroundColor: colors.surfaceVariant,
  },
  name: {
    ...fonts.title,
    marginBottom: spacing.xs,
  },
  username: {
    ...fonts.caption,
    marginBottom: spacing.sm,
  },
  bio: {
    ...fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  roleChip: {
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  roleText: {
    ...fonts.caption,
    fontSize: 11,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  email: {
    ...fonts.caption,
  },
  unverified: {
    ...fonts.caption,
    color: colors.warning,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    gap: spacing.lg,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    ...fonts.subtitle,
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...fonts.caption,
  },
  editButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  editButtonText: {
    ...fonts.subtitle,
    fontSize: 14,
    color: colors.background,
  },
  menuRow: {
    width: '100%',
    gap: spacing.sm,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  menuItemText: {
    ...fonts.body,
  },
  sectionTitle: {
    ...fonts.subtitle,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  cardWrapper: {
    marginBottom: spacing.md,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    marginTop: spacing.xl,
  },
  logoutText: {
    ...fonts.body,
    color: colors.error,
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
  bioInput: {
    minHeight: 80,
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
  saveButton: {
    flex: 1,
    padding: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  saveButtonText: {
    ...fonts.subtitle,
    color: colors.background,
  },
});
