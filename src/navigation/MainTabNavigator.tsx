import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colors } from '../constants/theme';
import { HomeScreen } from '../screens/home/HomeScreen';
import { StoryDetailScreen } from '../screens/home/StoryDetailScreen';
import { AuthorProfileScreen } from '../screens/home/AuthorProfileScreen';
import { CreateStoryScreen } from '../screens/create/CreateStoryScreen';
import { LibraryScreen } from '../screens/library/LibraryScreen';
import { OpenStoriesScreen } from '../screens/library/OpenStoriesScreen';
import { OpenStoryDetailScreen } from '../screens/library/OpenStoryDetailScreen';
import { VolumeDetailScreen } from '../screens/volumes/VolumeDetailScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { AccountScreen } from '../screens/profile/AccountScreen';
import { PricingScreen } from '../screens/profile/PricingScreen';
import { TeamsScreen } from '../screens/profile/TeamsScreen';
import { TeamDetailScreen } from '../screens/profile/TeamDetailScreen';
import { MessagesScreen } from '../screens/social/MessagesScreen';
import { ChatScreen } from '../screens/social/ChatScreen';
import { FollowersScreen } from '../screens/social/FollowersScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { SignupScreen } from '../screens/auth/SignupScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';
import { VerifyEmailScreen } from '../screens/auth/VerifyEmailScreen';

// --- Stack param lists ---
type HomeStackParamList = {
  Home: undefined;
  StoryDetail: { storyId: number };
  AuthorProfile: { userId: number };
};
type CreateStackParamList = {
  CreateStory: undefined;
};
type LibraryStackParamList = {
  Library: undefined;
  OpenStories: undefined;
  OpenStoryDetail: { storyId: number };
  VolumeDetail: { volumeId: number };
};
type ProfileStackParamList = {
  Profile: undefined;
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  VerifyEmail: { token: string };
  Account: undefined;
  Pricing: undefined;
  Teams: undefined;
  TeamDetail: { orgId?: number; teamId?: number };
  Messages: undefined;
  Chat: { userId: number; name: string };
  Followers: { userId: number; type: 'followers' | 'following' };
};

// --- Stacks ---
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const CreateStack = createNativeStackNavigator<CreateStackParamList>();
const LibraryStack = createNativeStackNavigator<LibraryStackParamList>();
const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();

const darkScreenOptions = {
  headerStyle: { backgroundColor: colors.background },
  headerTintColor: colors.text,
  headerTitleStyle: { color: colors.text },
  contentStyle: { backgroundColor: colors.background },
};

function HomeStackScreen() {
  return (
    <HomeStack.Navigator screenOptions={darkScreenOptions}>
      <HomeStack.Screen name="Home" component={HomeScreen} />
      <HomeStack.Screen name="StoryDetail" component={StoryDetailScreen} />
      <HomeStack.Screen name="AuthorProfile" component={AuthorProfileScreen} />
    </HomeStack.Navigator>
  );
}

function CreateStackScreen() {
  return (
    <CreateStack.Navigator screenOptions={darkScreenOptions}>
      <CreateStack.Screen name="CreateStory" component={CreateStoryScreen} />
    </CreateStack.Navigator>
  );
}

function LibraryStackScreen() {
  return (
    <LibraryStack.Navigator screenOptions={darkScreenOptions}>
      <LibraryStack.Screen name="Library" component={LibraryScreen} />
      <LibraryStack.Screen name="OpenStories" component={OpenStoriesScreen} />
      <LibraryStack.Screen name="OpenStoryDetail" component={OpenStoryDetailScreen} />
      <LibraryStack.Screen name="VolumeDetail" component={VolumeDetailScreen} />
    </LibraryStack.Navigator>
  );
}

function ProfileStackScreen() {
  return (
    <ProfileStack.Navigator screenOptions={darkScreenOptions} initialRouteName="Profile">
      <ProfileStack.Screen name="Profile" component={ProfileScreen} />
      <ProfileStack.Screen name="Login" component={LoginScreen} options={{ title: 'Sign In', headerShown: true }} />
      <ProfileStack.Screen name="Signup" component={SignupScreen} options={{ title: 'Sign Up', headerShown: true }} />
      <ProfileStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ title: 'Forgot Password' }} />
      <ProfileStack.Screen name="VerifyEmail" component={VerifyEmailScreen} options={{ headerShown: false }} />
      <ProfileStack.Screen name="Account" component={AccountScreen} />
      <ProfileStack.Screen name="Pricing" component={PricingScreen} />
      <ProfileStack.Screen name="Teams" component={TeamsScreen} />
      <ProfileStack.Screen name="TeamDetail" component={TeamDetailScreen} />
      <ProfileStack.Screen name="Messages" component={MessagesScreen} />
      <ProfileStack.Screen name="Chat" component={ChatScreen} />
      <ProfileStack.Screen name="Followers" component={FollowersScreen} />
    </ProfileStack.Navigator>
  );
}

// --- Main Tab Navigator ---
export type MainTabParamList = {
  HomeTab: undefined;
  CreateTab: undefined;
  LibraryTab: undefined;
  ProfileTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator() {
  const { isAuthenticated } = useAuth();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: { fontSize: 12 },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeStackScreen}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={color} />
          ),
        }}
      />
      {isAuthenticated && (
        <Tab.Screen
          name="CreateTab"
          component={CreateStackScreen}
          options={{
            title: 'Create',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="add-circle-outline" size={size} color={color} />
            ),
          }}
        />
      )}
      <Tab.Screen
        name="LibraryTab"
        component={LibraryStackScreen}
        options={{
          title: 'Library',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="library-outline" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileStackScreen}
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
