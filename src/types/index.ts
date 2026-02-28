export interface StoryPage {
  pageNumber: number;
  text: string;
  imageDescription?: string;
  illustrationUrl?: string;
}

export interface Character {
  name: string;
  description: string;
  role: string;
  avatarUrl?: string;
}

export interface Story {
  id: number;
  title: string;
  summary: string;
  genre: string;
  artStyle: string;
  cover: { illustrationUrl: string; title?: string };
  storyPages: {
    title: string;
    summary?: string;
    pages: StoryPage[];
  };
  characters: Character[];
  userId: number;
  author?: { id: number; name: string; picture: string };
  pageCount: number;
  tags?: string[];
  coverUrl?: string;
  createdAt: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
  picture?: string;
  role: string;
  plan: string;
  hasPassword?: boolean;
  emailVerified?: boolean;
}

export interface AuthUser {
  id: number;
  email?: string;
  name?: string;
  picture?: string;
  dbUser?: User;
  exp?: number;
}

export interface UserProfile {
  id: number;
  email: string;
  name: string;
  username?: string;
  picture?: string;
  bio?: string;
  role: string;
  isPublic?: boolean;
  followerCount: number;
  followingCount: number;
  storyCount: number;
  createdAt: string;
}

export interface Draft {
  jobId: string;
  story: string;
  genre?: string;
  artStyleKey?: string;
  characters?: Character[];
  storyPages?: any[];
  phase: string;
  status: string;
  savedAt?: string;
}

export interface Message {
  id: number;
  senderId: number;
  recipientId: number;
  content: string;
  read: boolean;
  createdAt: string;
}

export interface Conversation {
  userId: number;
  name: string;
  picture?: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface OpenStory {
  id: number;
  title: string;
  story: string;
  genre?: string;
  userId: number;
  authorName: string;
  authorPicture?: string;
  votes: number;
  hasVoted?: boolean;
  commentCount: number;
  images?: { id: number; image_url: string }[];
  createdAt: string;
}

export interface Volume {
  id: number;
  title: string;
  description?: string;
  userId: number;
  storyCount: number;
  createdAt: string;
}

export interface PlanStatus {
  plan: string;
  inTeam: boolean;
  freeTokensUsed: number;
  freeTokensLimit: number;
  upgradeRequired: boolean;
  proPriceCents: number;
  proCurrency: string;
}
