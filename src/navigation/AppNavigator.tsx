import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { DarkTheme, NavigationContainer, LinkingOptions } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { useAuth } from '../context/AuthContext';
import { MainTabNavigator } from './MainTabNavigator';
import { colors } from '../constants/theme';

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.primary,
  },
};

function SplashScreen() {
  return (
    <View style={splashStyles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={splashStyles.text}>Epic Woven</Text>
    </View>
  );
}

const splashStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  text: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
});

const linking: LinkingOptions<any> = {
  prefixes: [Linking.createURL('/'), 'https://www.epicwoven.com', 'epicwoven://'],
  config: {
    screens: {
      HomeTab: {
        screens: {
          StoryDetail: 'story/:storyId',
          AuthorProfile: 'author/:userId',
        },
      },
      VerifyEmail: 'verify-email',
    },
  },
};

export function AppNavigator() {
  const { loading } = useAuth();

  if (loading) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer theme={navTheme} linking={linking}>
      <MainTabNavigator />
    </NavigationContainer>
  );
}
