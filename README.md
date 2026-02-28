# Epic Woven Mobile

React Native (Expo) mobile app for Epic Woven — an AI-powered story generation platform.

## Prerequisites

- Node.js 18+
- Expo CLI (`npx expo`)
- iOS Simulator (macOS) or Android Emulator

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npx expo start

# Run on iOS Simulator
npx expo run:ios

# Run on Android Emulator
npx expo run:android
```

## API Configuration

The app connects to the same backend as the web app. The base URL is configured in `src/services/api.ts`:

- **Development**: `http://10.0.2.2:3001` (Android emulator) or `http://localhost:3001` (iOS simulator)
- **Production**: `https://www.epicwoven.com`

## Project Structure

```
src/
  navigation/          # React Navigation setup (tabs, stacks)
  screens/             # Screen components organized by feature
    auth/              # Login, Signup, ForgotPassword, VerifyEmail
    home/              # Home feed, Story detail, Author profile
    create/            # 5-step story creation flow
    library/           # Library, Open Stories
    social/            # Messages, Chat, Followers
    profile/           # Profile, Account, Pricing, Teams
    volumes/           # Volume detail
  components/          # Reusable UI components
  context/             # React Context (AuthContext)
  hooks/               # React Query hooks (data fetching)
  services/            # API service, Query client
  constants/           # Theme, genres
  types/               # TypeScript interfaces
```

## Tech Stack

- **Expo** (managed workflow) with TypeScript
- **React Navigation** (native stack + bottom tabs)
- **React Query** for data fetching and caching
- **AsyncStorage** for auth persistence
- **expo-image** for optimized image loading
