export type AppId =
  | 'home'
  | 'ui-store'
  | 'youtube'
  | 'tiktok'
  | 'instagram'
  | 'facebook'
  | 'messages'
  | 'phone'
  | 'bank'
  | 'business'
  | 'trading'
  | 'music'
  | 'games'
  | 'uigpt'
  | 'settings'
  | 'maps'
  | 'weather'
  | 'calendar'
  | 'notes'
  | 'news'
  | 'market'
  | 'travel'
  | 'delivery'
  | 'learn'
  | 'world'
  | 'camera';

export type AppWorldCategory =
  | 'All Apps'
  | 'Social'
  | 'Entertainment'
  | 'Finance & Business'
  | 'Productivity & Life';

export type StartupStage =
  | 'startup'
  | 'loading'
  | 'welcome'
  | 'auth'
  | 'security-verify'
  | 'onboarding'
  | 'dashboard';

export type AuthMode = 'signin' | 'signup' | 'username' | 'forgot-password';

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatarUrl: string;
  level: number;
  tier: 'Standard' | 'Premium';
  interests: string[];
  onboardingCompleted: boolean;
  createdAt: string;
  settings: {
    theme: 'dark' | 'light';
    notificationsEnabled: boolean;
    offlineSyncEnabled: boolean;
    parentalMode: boolean;
    reducedMotion: boolean;
    largeText: boolean;
    twoFactorEnabled: boolean;
    wallpaper: 'obsidian' | 'skyline' | 'crimson';
  };
}

export interface ActiveSession {
  id: string;
  userId: string;
  deviceLabel: string;
  platform: string;
  ipAddress: string;
  createdAt: string;
  lastActiveAt: string;
  isCurrent?: boolean;
}

export interface EcosystemAppItem {
  id: AppId;
  name: string;
  tagline: string;
  description: string;
  category: Exclude<AppWorldCategory, 'All Apps'>;
  version: string;
  sizeMb: number;
  rating: number;
  reviewCount: number;
  installed: boolean;
  featuredInCore?: boolean;
  developer: string;
  updateAvailable?: boolean;
  reviews: {
    id: string;
    author: string;
    rating: number;
    comment: string;
    createdAt: string;
  }[];
}

export interface BankTransaction {
  id: string;
  type: 'credit' | 'debit';
  ledger: 'sandbox_bank' | 'virtual_wallet';
  title: string;
  counterparty: string;
  amount: number;
  currency: 'NGN' | 'UCOINS';
  category: string;
  createdAt: string;
  reference: string;
}

export interface BankState {
  sandboxBalanceNgn: number;
  virtualCoins: number;
  virtualBonusNgn: number;
  lastDailyClaimDate: string | null;
  dailyStreak: number;
  transactions: BankTransaction[];
}

export interface MessageItem {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  type: 'text' | 'voice' | 'media';
  durationSec?: number;
  status: 'sent' | 'delivered' | 'read';
  createdAt: string;
}

export interface MessageThread {
  id: string;
  title: string;
  handle: string;
  isGroup: boolean;
  externalPhone?: string;
  unreadCount: number;
  lastActivityAt: string;
  messages: MessageItem[];
}

export interface ContactItem {
  id: string;
  name: string;
  phone: string;
  handle: string;
  company?: string;
  favorite: boolean;
}

export interface CallLogItem {
  id: string;
  contactName: string;
  phone: string;
  direction: 'outgoing' | 'incoming' | 'missed';
  channel: 'unidentified_voip' | 'pstn_requires_carrier';
  durationSec: number;
  createdAt: string;
}

export interface VideoItem {
  id: string;
  title: string;
  channel: string;
  views: string;
  duration: string;
  category: 'Music' | 'Tech' | 'Gaming' | 'Live';
  thumbnail: string;
  accentColor: string;
  description: string;
  offlinePermitted: boolean;
  savedOffline: boolean;
  likes: number;
  comments: { id: string; author: string; text: string; createdAt: string }[];
}

export interface ShortVideoItem {
  id: string;
  creator: string;
  handle: string;
  caption: string;
  soundTitle: string;
  thumbnail: string;
  likes: number;
  likedByMe: boolean;
  shares: number;
  comments: { id: string; author: string; text: string; createdAt: string }[];
}

export interface SocialPost {
  id: string;
  platform: 'instagram' | 'facebook';
  author: string;
  handle: string;
  location?: string;
  image?: string;
  caption: string;
  likes: number;
  likedByMe: boolean;
  createdAt: string;
  comments: { id: string; author: string; text: string; createdAt: string }[];
}

export interface BusinessProduct {
  id: string;
  name: string;
  category: string;
  priceNgn: number;
  stock: number;
  active: boolean;
  salesCount: number;
}

export interface BusinessOrder {
  id: string;
  customerName: string;
  productName: string;
  amountNgn: number;
  status: 'pending' | 'processing' | 'fulfilled';
  createdAt: string;
}

export interface MarketTicker {
  symbol: string;
  name: string;
  priceUsd: number;
  changePct24h: number;
  history: number[];
}

export interface TradingPosition {
  id: string;
  symbol: string;
  side: 'buy' | 'sell';
  quantity: number;
  entryPriceUsd: number;
  createdAt: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  bpm: number;
  rootFreq: number;
  genre: string;
  coverImage?: string;
  savedOffline: boolean;
}

export interface LeaderboardEntry {
  id: string;
  player: string;
  gameId: string;
  gameTitle: string;
  score: number;
  rewardCoins: number;
  achievedAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  category: 'Work' | 'Personal' | 'Ecosystem';
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  folder: 'Personal' | 'Business' | 'Cloud Drafts';
  updatedAt: string;
  synced: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  appId: AppId;
  read: boolean;
  createdAt: string;
}

export interface UniversalSearchItem {
  id: string;
  type: 'app' | 'person' | 'video' | 'music' | 'business' | 'product' | 'game' | 'location';
  title: string;
  subtitle: string;
  targetAppId: AppId;
}
