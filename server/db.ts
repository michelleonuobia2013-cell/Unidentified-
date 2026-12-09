import fs from 'fs';
import path from 'path';
import type {
  ActiveSession,
  BankState,
  BusinessOrder,
  BusinessProduct,
  CalendarEvent,
  CallLogItem,
  ContactItem,
  EcosystemAppItem,
  LeaderboardEntry,
  MarketTicker,
  MessageThread,
  MusicTrack,
  NoteItem,
  NotificationItem,
  ShortVideoItem,
  SocialPost,
  TradingPosition,
  UserProfile,
  VideoItem,
} from '../src/types/unidentified';
import { hashPassword } from './auth';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface RecoveryRecord {
  userId: string;
  email: string;
  codeHash: string;
  expiresAt: string;
  verified: boolean;
}

export interface UnidentifiedDatabase {
  users: StoredUser[];
  sessions: ActiveSession[];
  recoveryRecords: RecoveryRecord[];
  apps: EcosystemAppItem[];
  bankByUser: Record<string, BankState>;
  threadsByUser: Record<string, MessageThread[]>;
  contactsByUser: Record<string, ContactItem[]>;
  callLogsByUser: Record<string, CallLogItem[]>;
  videos: VideoItem[];
  shorts: ShortVideoItem[];
  posts: SocialPost[];
  products: BusinessProduct[];
  orders: BusinessOrder[];
  tickers: MarketTicker[];
  positionsByUser: Record<string, TradingPosition[]>;
  tracks: MusicTrack[];
  leaderboard: LeaderboardEntry[];
  eventsByUser: Record<string, CalendarEvent[]>;
  notesByUser: Record<string, NoteItem[]>;
  notificationsByUser: Record<string, NotificationItem[]>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'unidentified-db.json');

export function createInitialUserEcosystem(userId: string, isDemoMichelle = false) {
  const now = new Date().toISOString();
  const bank: BankState = isDemoMichelle
    ? {
        sandboxBalanceNgn: 250750,
        virtualCoins: 1250,
        virtualBonusNgn: 120500,
        lastDailyClaimDate: null,
        dailyStreak: 5,
        transactions: [
          {
            id: 'tx-1',
            type: 'credit',
            ledger: 'sandbox_bank',
            title: 'Client Retainer Settlement',
            counterparty: 'Apex Studio Lagos',
            amount: 100000,
            currency: 'NGN',
            category: 'Business Income',
            createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
            reference: 'UNI-SBX-849201',
          },
          {
            id: 'tx-2',
            type: 'debit',
            ledger: 'sandbox_bank',
            title: 'Cloud Storage Pro Renewal',
            counterparty: 'UNIDENTIFIED Cloud',
            amount: 14500,
            currency: 'NGN',
            category: 'Subscriptions',
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
            reference: 'UNI-SBX-849112',
          },
          {
            id: 'tx-3',
            type: 'credit',
            ledger: 'virtual_wallet',
            title: 'Quiz Master Achievement',
            counterparty: 'UNIDENTIFIED Rewards',
            amount: 1000,
            currency: 'UCOINS',
            category: 'Gaming Rewards',
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
            reference: 'UNI-VRT-104421',
          },
        ],
      }
    : {
        sandboxBalanceNgn: 50000,
        virtualCoins: 250,
        virtualBonusNgn: 10000,
        lastDailyClaimDate: null,
        dailyStreak: 1,
        transactions: [
          {
            id: `tx-welcome-${userId}`,
            type: 'credit',
            ledger: 'virtual_wallet',
            title: 'Welcome Ecosystem Grant',
            counterparty: 'UNIDENTIFIED Rewards',
            amount: 250,
            currency: 'UCOINS',
            category: 'Onboarding',
            createdAt: now,
            reference: `UNI-VRT-${Math.floor(100000 + Math.random() * 899999)}`,
          },
        ],
      };

  const threads: MessageThread[] = [
    {
      id: 'thr-bestie',
      title: 'Bestie',
      handle: '@amara.vibe',
      isGroup: false,
      unreadCount: 1,
      lastActivityAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
      messages: [
        {
          id: 'm-1',
          senderId: 'contact-bestie',
          senderName: 'Bestie',
          text: 'Hey Michelle! Did you test the new UNIDENTIFIED Music studio?',
          type: 'text',
          status: 'read',
          createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
        },
        {
          id: 'm-2',
          senderId: 'contact-bestie',
          senderName: 'Bestie',
          text: 'Meet up at Victoria Island later tonight?',
          type: 'text',
          status: 'delivered',
          createdAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
        },
      ],
    },
    {
      id: 'thr-daniel',
      title: 'King_Daniel',
      handle: '@king_daniel',
      isGroup: false,
      externalPhone: '+2348012345678',
      unreadCount: 0,
      lastActivityAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      messages: [
        {
          id: 'm-3',
          senderId: userId,
          senderName: 'You',
          text: 'Sent the creative brief over UNIDENTIFIED Cloud.',
          type: 'text',
          status: 'read',
          createdAt: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
        },
        {
          id: 'm-4',
          senderId: 'contact-daniel',
          senderName: 'King_Daniel',
          text: 'Okay 👍 got it, reviewing the numbers now.',
          type: 'text',
          status: 'read',
          createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
        },
      ],
    },
    {
      id: 'thr-mimi',
      title: 'Pretty_Mimi',
      handle: '@pretty_mimi',
      isGroup: false,
      unreadCount: 1,
      lastActivityAt: new Date(Date.now() - 1000 * 60 * 75).toISOString(),
      messages: [
        {
          id: 'm-5',
          senderId: 'contact-mimi',
          senderName: 'Pretty_Mimi',
          text: 'See you soon ❤️ bringing the new studio lenses.',
          type: 'text',
          status: 'delivered',
          createdAt: new Date(Date.now() - 1000 * 60 * 75).toISOString(),
        },
      ],
    },
    {
      id: 'thr-creators',
      title: 'UNIDENTIFIED Creators Core',
      handle: '#creators-hq',
      isGroup: true,
      unreadCount: 0,
      lastActivityAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
      messages: [
        {
          id: 'm-6',
          senderId: 'contact-daniel',
          senderName: 'King_Daniel',
          text: 'Weekend tournament kicks off Saturday 19:00 WAT.',
          type: 'text',
          status: 'read',
          createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
        },
      ],
    },
  ];

  const contacts: ContactItem[] = [
    { id: 'c-1', name: 'Amara (Bestie)', phone: '+234 803 555 0114', handle: '@amara.vibe', company: 'Vibe Collective', favorite: true },
    { id: 'c-2', name: 'Daniel Adeyemi (King_Daniel)', phone: '+234 801 234 5678', handle: '@king_daniel', company: 'Apex Studio', favorite: true },
    { id: 'c-3', name: 'Mimi Okafor (Pretty_Mimi)', phone: '+234 809 882 3401', handle: '@pretty_mimi', company: 'Lagos Visuals', favorite: true },
    { id: 'c-4', name: 'UNIDENTIFIED Support Desk', phone: '+234 700 864 3368', handle: '@support', company: 'UNIDENTIFIED HQ', favorite: false },
  ];

  const callLogs: CallLogItem[] = [
    {
      id: 'call-1',
      contactName: 'Daniel Adeyemi (King_Daniel)',
      phone: '+234 801 234 5678',
      direction: 'outgoing',
      channel: 'unidentified_voip',
      durationSec: 248,
      createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    },
    {
      id: 'call-2',
      contactName: 'Amara (Bestie)',
      phone: '+234 803 555 0114',
      direction: 'incoming',
      channel: 'unidentified_voip',
      durationSec: 412,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    },
  ];

  const events: CalendarEvent[] = [
    { id: 'ev-1', title: 'UNIDENTIFIED Ecosystem Keynote Sync', date: '2026-12-15', time: '10:00', category: 'Ecosystem' },
    { id: 'ev-2', title: 'Studio Brand Shoot — Victoria Island', date: '2026-12-16', time: '14:30', category: 'Work' },
    { id: 'ev-3', title: 'Racing Realm Ranked Qualifier', date: '2026-12-19', time: '19:00', category: 'Personal' },
  ];

  const notes: NoteItem[] = [
    {
      id: 'note-1',
      title: 'Q1 Creative World Blueprint',
      content: 'Unify UNIDENTIFIED Store exclusives with short-form music launches and creator storefront bundles.',
      folder: 'Business',
      updatedAt: now,
      synced: true,
    },
    {
      id: 'note-2',
      title: 'Lagos Packing & Travel Checklist',
      content: 'Passport, studio microphone, power bank, camera ND filters, and offline music playlists synced.',
      folder: 'Personal',
      updatedAt: now,
      synced: true,
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      title: 'New message from Bestie',
      body: 'Meet up at Victoria Island later tonight?',
      appId: 'messages',
      read: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
    },
    {
      id: 'notif-2',
      title: 'UI Store Update Ready',
      body: 'UNIDENTIFIED Learn v2.4 is available for installation.',
      appId: 'ui-store',
      read: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
    },
    {
      id: 'notif-3',
      title: 'Daily Rewards Available',
      body: 'Claim your daily U-Coin streak inside Bank & Wallet.',
      appId: 'bank',
      read: true,
      createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    },
  ];

  return { bank, threads, contacts, callLogs, events, notes, notifications };
}

function buildSeedDatabase(): UnidentifiedDatabase {
  const demoUserId = 'user-michelle';
  const demoEmail = 'michelleonuobia2013@gmail.com';
  const now = new Date().toISOString();
  const michelleEco = createInitialUserEcosystem(demoUserId, true);

  const apps: EcosystemAppItem[] = [
    {
      id: 'ui-store',
      name: 'UI Store',
      tagline: 'Official ecosystem marketplace',
      description: 'Discover, install, update, and manage verified UNIDENTIFIED modules across every device.',
      category: 'Productivity & Life',
      version: '4.2.0',
      sizeMb: 28,
      rating: 4.9,
      reviewCount: 1842,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Systems',
      reviews: [
        { id: 'r1', author: 'Daniel A.', rating: 5, comment: 'Instant module installs and clean version tracking.', createdAt: '2026-12-01' },
      ],
    },
    {
      id: 'youtube',
      name: 'YouTube',
      tagline: 'Long-form & creator video streaming',
      description: 'Stream long videos, shorts, subscriptions, comments, and licensed offline clips.',
      category: 'Entertainment',
      version: '3.8.1',
      sizeMb: 44,
      rating: 4.8,
      reviewCount: 9420,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Media Partners',
      reviews: [],
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      tagline: 'Short-form vertical creator stream',
      description: 'Vertical short-form feeds, trending sounds, creator profiles, comments, and shares.',
      category: 'Entertainment',
      version: '3.5.0',
      sizeMb: 39,
      rating: 4.8,
      reviewCount: 7310,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Media Partners',
      reviews: [],
    },
    {
      id: 'instagram',
      name: 'Instagram',
      tagline: 'Visual stories, posts & reels',
      description: 'Share curated photography, stories, reels, likes, and direct creator threads.',
      category: 'Social',
      version: '4.0.2',
      sizeMb: 36,
      rating: 4.7,
      reviewCount: 6812,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Social',
      reviews: [],
    },
    {
      id: 'facebook',
      name: 'Facebook',
      tagline: 'Communities, groups & marketplace',
      description: 'Connect with friends, pages, local community groups, and peer listings.',
      category: 'Social',
      version: '3.9.4',
      sizeMb: 42,
      rating: 4.5,
      reviewCount: 5120,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Social',
      reviews: [],
    },
    {
      id: 'messages',
      name: 'Messages',
      tagline: 'Private & group messaging',
      description: 'Real-time ecosystem messaging, voice notes, delivery indicators, and search.',
      category: 'Social',
      version: '2.9.0',
      sizeMb: 19,
      rating: 4.9,
      reviewCount: 4100,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Comms',
      reviews: [],
    },
    {
      id: 'phone',
      name: 'Phone',
      tagline: 'Dialer, contacts & call history',
      description: 'Precision dial pad, contacts sync, call history, voicemail, and carrier status.',
      category: 'Social',
      version: '2.4.1',
      sizeMb: 16,
      rating: 4.8,
      reviewCount: 2890,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Comms',
      reviews: [],
    },
    {
      id: 'bank',
      name: 'Bank & Wallet',
      tagline: 'Sandbox ledger & virtual rewards',
      description: 'Structured financial ledger, transfer controls, and separated U-Coin virtual rewards wallet.',
      category: 'Finance & Business',
      version: '5.1.0',
      sizeMb: 24,
      rating: 4.9,
      reviewCount: 5340,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED FinTech',
      reviews: [],
    },
    {
      id: 'business',
      name: 'Business',
      tagline: 'Merchant storefront & orders',
      description: 'Manage business inventory, customer orders, sales analytics, and store listings.',
      category: 'Finance & Business',
      version: '3.2.0',
      sizeMb: 31,
      rating: 4.8,
      reviewCount: 1920,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Commerce',
      reviews: [],
    },
    {
      id: 'trading',
      name: 'Trading',
      tagline: 'Markets & paper trading simulator',
      description: 'Live market watchlists, interactive price charts, and educational paper trading positions.',
      category: 'Finance & Business',
      version: '2.7.5',
      sizeMb: 29,
      rating: 4.7,
      reviewCount: 2340,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Markets',
      reviews: [],
    },
    {
      id: 'music',
      name: 'Music',
      tagline: 'Studio audio streaming & playlists',
      description: 'Play curated studio tracks with Web Audio synthesis, search, and offline saved playlists.',
      category: 'Entertainment',
      version: '4.1.0',
      sizeMb: 26,
      rating: 4.9,
      reviewCount: 6200,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Audio',
      reviews: [],
    },
    {
      id: 'games',
      name: 'Games',
      tagline: 'Arcade library, quiz & leaderboards',
      description: 'Play Orbital Reflex and the UNIDENTIFIED 40-Question Challenge to earn virtual U-Coins.',
      category: 'Entertainment',
      version: '4.4.0',
      sizeMb: 62,
      rating: 4.9,
      reviewCount: 8140,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Play',
      reviews: [],
    },
    {
      id: 'uigpt',
      name: 'UIGPT',
      tagline: 'Dedicated intelligence & production',
      description: 'Independent AI workspace for research, writing, conversation, and movie storyboarding.',
      category: 'Productivity & Life',
      version: '4.0.0',
      sizeMb: 22,
      rating: 4.9,
      reviewCount: 7450,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Intelligence',
      reviews: [],
    },
    {
      id: 'settings',
      name: 'Settings',
      tagline: 'Security, sessions & preferences',
      description: 'Manage active device sessions, password security, theme, accessibility, and cloud backups.',
      category: 'Productivity & Life',
      version: '2.0.0',
      sizeMb: 12,
      rating: 4.9,
      reviewCount: 1500,
      installed: true,
      featuredInCore: true,
      developer: 'UNIDENTIFIED Systems',
      reviews: [],
    },
    {
      id: 'maps',
      name: 'Maps',
      tagline: 'Interactive city navigation',
      description: 'Explore districts, plan routes, check ETA, and bookmark key destinations.',
      category: 'Productivity & Life',
      version: '3.1.2',
      sizeMb: 48,
      rating: 4.7,
      reviewCount: 3200,
      installed: true,
      developer: 'UNIDENTIFIED Geo',
      reviews: [],
    },
    {
      id: 'weather',
      name: 'Weather',
      tagline: 'Forecasts & atmospheric radar',
      description: 'Real-time local Lagos conditions, 7-day forecasts, UV index, and multi-city tracking.',
      category: 'Productivity & Life',
      version: '2.2.0',
      sizeMb: 14,
      rating: 4.8,
      reviewCount: 2150,
      installed: true,
      developer: 'UNIDENTIFIED Geo',
      reviews: [],
    },
    {
      id: 'calendar',
      name: 'Calendar',
      tagline: 'Schedules & smart reminders',
      description: 'Organize events, launches, and ecosystem reminders with cross-device sync.',
      category: 'Productivity & Life',
      version: '2.5.0',
      sizeMb: 15,
      rating: 4.8,
      reviewCount: 1840,
      installed: true,
      developer: 'UNIDENTIFIED Productivity',
      reviews: [],
    },
    {
      id: 'notes',
      name: 'Notes & Cloud',
      tagline: 'Encrypted notes & file vault',
      description: 'Write synced notes, organize business drafts, and manage cloud files.',
      category: 'Productivity & Life',
      version: '2.8.0',
      sizeMb: 18,
      rating: 4.8,
      reviewCount: 2010,
      installed: true,
      developer: 'UNIDENTIFIED Cloud',
      reviews: [],
    },
    {
      id: 'news',
      name: 'UNIDENTIFIED News',
      tagline: 'Global & technology briefings',
      description: 'Curated editorial briefings across technology, finance, culture, and Africa innovation.',
      category: 'Productivity & Life',
      version: '2.1.0',
      sizeMb: 16,
      rating: 4.7,
      reviewCount: 1640,
      installed: true,
      developer: 'UNIDENTIFIED Editorial',
      reviews: [],
    },
    {
      id: 'market',
      name: 'UNIDENTIFIED Market',
      tagline: 'Curated hardware & fashion retail',
      description: 'Browse verified studio gear, flagship electronics, and creator drops.',
      category: 'Finance & Business',
      version: '2.6.0',
      sizeMb: 34,
      rating: 4.7,
      reviewCount: 1490,
      installed: false,
      updateAvailable: false,
      developer: 'UNIDENTIFIED Commerce',
      reviews: [],
    },
    {
      id: 'learn',
      name: 'UNIDENTIFIED Learn',
      tagline: 'Interactive courses & classrooms',
      description: 'Structured modules on software engineering, design systems, and capital markets.',
      category: 'Productivity & Life',
      version: '2.4.0',
      sizeMb: 38,
      rating: 4.9,
      reviewCount: 2780,
      installed: false,
      updateAvailable: true,
      developer: 'UNIDENTIFIED Academy',
      reviews: [],
    },
    {
      id: 'travel',
      name: 'UNIDENTIFIED Travel',
      tagline: 'Flights, stays & itinerary planner',
      description: 'Plan international trips, compare routes, and manage travel itineraries.',
      category: 'Productivity & Life',
      version: '2.0.4',
      sizeMb: 32,
      rating: 4.6,
      reviewCount: 1120,
      installed: false,
      developer: 'UNIDENTIFIED Mobility',
      reviews: [],
    },
    {
      id: 'delivery',
      name: 'UNIDENTIFIED Delivery',
      tagline: 'Express food & parcel dispatch',
      description: 'Order meals, groceries, and courier pickups across supported metro zones.',
      category: 'Productivity & Life',
      version: '2.3.1',
      sizeMb: 29,
      rating: 4.6,
      reviewCount: 1890,
      installed: false,
      developer: 'UNIDENTIFIED Logistics',
      reviews: [],
    },
    {
      id: 'world',
      name: 'UNIDENTIFIED World',
      tagline: 'Interactive virtual city spaces',
      description: 'Explore digital lounges, showcase galleries, and virtual flagship districts.',
      category: 'Entertainment',
      version: '1.9.0',
      sizeMb: 74,
      rating: 4.8,
      reviewCount: 2290,
      installed: false,
      developer: 'UNIDENTIFIED Spatial',
      reviews: [],
    },
  ];

  return {
    users: [
      {
        id: demoUserId,
        username: 'michelle',
        displayName: 'Michelle',
        email: demoEmail,
        avatarUrl: '/assets/brand/michelle-avatar.png',
        level: 42,
        tier: 'Premium',
        interests: ['Entertainment', 'Finance & Business', 'Social', 'Gaming', 'AI Production'],
        onboardingCompleted: true,
        createdAt: now,
        passwordHash: hashPassword('Unidentified2026!'),
        settings: {
          theme: 'dark',
          notificationsEnabled: true,
          offlineSyncEnabled: true,
          parentalMode: false,
          reducedMotion: false,
          largeText: false,
          twoFactorEnabled: true,
          wallpaper: 'obsidian',
        },
      },
    ],
    sessions: [],
    recoveryRecords: [],
    apps,
    bankByUser: { [demoUserId]: michelleEco.bank },
    threadsByUser: { [demoUserId]: michelleEco.threads },
    contactsByUser: { [demoUserId]: michelleEco.contacts },
    callLogsByUser: { [demoUserId]: michelleEco.callLogs },
    eventsByUser: { [demoUserId]: michelleEco.events },
    notesByUser: { [demoUserId]: michelleEco.notes },
    notificationsByUser: { [demoUserId]: michelleEco.notifications },
    videos: [
      {
        id: 'vid-1',
        title: 'Midnight Syndicate — Official Concept Featurette',
        channel: 'UNIDENTIFIED Cinema',
        views: '1.8M views',
        duration: '14:22',
        category: 'Live',
        thumbnail: '/assets/brand/yt-featured.png',
        accentColor: '#dc2626',
        description: 'Behind the obsidian skyline visual language and acoustic score of Midnight Syndicate.',
        offlinePermitted: true,
        savedOffline: true,
        likes: 94200,
        comments: [
          { id: 'vc-1', author: 'King_Daniel', text: 'The lighting choreography on the skyline sequence is razor sharp.', createdAt: '2h ago' },
        ],
      },
      {
        id: 'vid-2',
        title: 'Racing Realm 2026 — Next-Gen Telemetry Walkthrough',
        channel: 'UNIDENTIFIED Play',
        views: '640K views',
        duration: '09:48',
        category: 'Gaming',
        thumbnail: '/assets/brand/game-car.png',
        accentColor: '#3b82f6',
        description: 'Frame-by-frame physics breakdown and championship track tactics.',
        offlinePermitted: true,
        savedOffline: false,
        likes: 31800,
        comments: [],
      },
      {
        id: 'vid-3',
        title: 'Lagos Sunset Sessions — Analog Synth Live Set',
        channel: 'UNIDENTIFIED Audio',
        views: '412K views',
        duration: '28:15',
        category: 'Music',
        thumbnail: '/assets/brand/insta-sunset.png',
        accentColor: '#f59e0b',
        description: 'Recorded live overlooking Victoria Island lagoon at golden hour.',
        offlinePermitted: false,
        savedOffline: false,
        likes: 22400,
        comments: [],
      },
      {
        id: 'vid-4',
        title: 'Designing Cross-Platform Obsidian Interfaces',
        channel: 'UNIDENTIFIED Engineering',
        views: '198K views',
        duration: '18:05',
        category: 'Tech',
        thumbnail: '/assets/brand/skyline-banner.png',
        accentColor: '#a1a1aa',
        description: 'How metallic silver typography and controlled crimson accents scale from phones to 4K desktops.',
        offlinePermitted: true,
        savedOffline: false,
        likes: 14900,
        comments: [],
      },
    ],
    shorts: [
      {
        id: 'short-1',
        creator: 'Amara Vibe',
        handle: '@amara.vibe',
        caption: 'Golden hour check-in before the studio showcase #UNIDENTIFIED',
        soundTitle: 'Velvet Horizon — Studio Edit',
        thumbnail: '/assets/brand/tiktok-creator.png',
        likes: 356700,
        likedByMe: false,
        shares: 45200,
        comments: [
          { id: 'sc-1', author: 'Pretty_Mimi', text: 'Obsessed with this palette!', createdAt: '18m ago' },
        ],
      },
      {
        id: 'short-2',
        creator: 'Apex Motorsport',
        handle: '@apex.racing',
        caption: 'Midnight apex run through District 04.',
        soundTitle: 'Redline Pulse — 128 BPM',
        thumbnail: '/assets/brand/supercar-showcase.png',
        likes: 184200,
        likedByMe: true,
        shares: 19400,
        comments: [],
      },
      {
        id: 'short-3',
        creator: 'UNIDENTIFIED World',
        handle: '@u.world',
        caption: 'Your World. Your Rules. Walking the skybridge.',
        soundTitle: 'Obsidian Drift — Ambient',
        thumbnail: '/assets/brand/hero-world.png',
        likes: 241000,
        likedByMe: false,
        shares: 28100,
        comments: [],
      },
    ],
    posts: [
      {
        id: 'post-ig-1',
        platform: 'instagram',
        author: 'Michelle',
        handle: '@michelle',
        location: 'Victoria Island, Lagos',
        image: '/assets/brand/insta-sunset.png',
        caption: 'Good vibes only when the skyline hits golden hour.',
        likes: 1842,
        likedByMe: false,
        createdAt: '2h ago',
        comments: [
          { id: 'pc-1', author: 'amara.vibe', text: 'Pure calm.', createdAt: '1h ago' },
        ],
      },
      {
        id: 'post-ig-2',
        platform: 'instagram',
        author: 'Apex Motorsport',
        handle: '@apex.racing',
        location: 'Circuit Alpha',
        image: '/assets/brand/supercar-showcase.png',
        caption: 'Carbon black & crimson headlights ready for the weekend qualifier.',
        likes: 3290,
        likedByMe: true,
        createdAt: '5h ago',
        comments: [],
      },
      {
        id: 'post-fb-1',
        platform: 'facebook',
        author: 'UNIDENTIFIED Creators Guild',
        handle: 'Public Group · 18.4K members',
        location: 'Lagos & London',
        image: '/assets/brand/skyline-banner.png',
        caption: 'Welcome to this week’s showcase! Drop your latest music tracks, digital stores, and UIGPT film storyboards below.',
        likes: 412,
        likedByMe: false,
        createdAt: '3h ago',
        comments: [
          { id: 'fc-1', author: 'Daniel Adeyemi', text: 'Just launched our new audio pack in Business!', createdAt: '2h ago' },
        ],
      },
    ],
    products: [
      { id: 'prod-1', name: 'UNIDENTIFIED Obsidian Hoodie', category: 'Apparel', priceNgn: 48500, stock: 34, active: true, salesCount: 128 },
      { id: 'prod-2', name: 'Studio Silver Reference Headphones', category: 'Audio Hardware', priceNgn: 185000, stock: 12, active: true, salesCount: 46 },
      { id: 'prod-3', name: 'Creator LUT & Sound Design Pack', category: 'Digital Goods', priceNgn: 19000, stock: 999, active: true, salesCount: 312 },
    ],
    orders: [
      { id: 'ORD-4091', customerName: 'Tunde Bakare', productName: 'UNIDENTIFIED Obsidian Hoodie', amountNgn: 48500, status: 'pending', createdAt: 'Today, 11:20' },
      { id: 'ORD-4090', customerName: 'Chidinma Eze', productName: 'Studio Silver Reference Headphones', amountNgn: 185000, status: 'processing', createdAt: 'Today, 09:05' },
      { id: 'ORD-4089', customerName: 'David Cole', productName: 'Creator LUT & Sound Design Pack', amountNgn: 19000, status: 'fulfilled', createdAt: 'Yesterday' },
    ],
    tickers: [
      { symbol: 'BTC', name: 'Bitcoin (Simulated)', priceUsd: 99452.17, changePct24h: 2.36, history: [95100, 96200, 95800, 97400, 98150, 98900, 99452.17] },
      { symbol: 'ETH', name: 'Ethereum (Simulated)', priceUsd: 3842.6, changePct24h: 1.84, history: [3690, 3720, 3755, 3740, 3795, 3810, 3842.6] },
      { symbol: 'NVDA', name: 'NVIDIA Corp (Simulated)', priceUsd: 148.9, changePct24h: 3.12, history: [141.2, 143.5, 142.8, 145.1, 146.9, 147.4, 148.9] },
      { symbol: 'AAPL', name: 'Apple Inc (Simulated)', priceUsd: 244.3, changePct24h: -0.42, history: [246.1, 245.8, 245.0, 244.7, 245.2, 244.8, 244.3] },
    ],
    positionsByUser: {
      [demoUserId]: [
        { id: 'pos-1', symbol: 'BTC', side: 'buy', quantity: 0.15, entryPriceUsd: 96200, createdAt: now },
      ],
    },
    tracks: [
      { id: 'trk-1', title: 'Obsidian Skyline', artist: 'UNIDENTIFIED Collective', album: 'Night Protocol', durationSec: 184, bpm: 118, rootFreq: 220, genre: 'Electronic Noir', coverImage: '/assets/brand/skyline-banner.png', savedOffline: true },
      { id: 'trk-2', title: 'Crimson Orbit', artist: 'Kaelen & Mira', album: 'Infinite Possibilities', durationSec: 212, bpm: 124, rootFreq: 246.94, genre: 'Synthwave', coverImage: '/assets/brand/supercar-showcase.png', savedOffline: false },
      { id: 'trk-3', title: 'Victoria Island Dusk', artist: 'Amara Vibe', album: 'Coastal Resonance', durationSec: 196, bpm: 98, rootFreq: 196, genre: 'Afro-Ambient', coverImage: '/assets/brand/insta-sunset.png', savedOffline: true },
      { id: 'trk-4', title: 'Silver Horizon', artist: 'Vesper Orchestra', album: 'Monolith Sessions', durationSec: 230, bpm: 90, rootFreq: 261.63, genre: 'Cinematic', coverImage: '/assets/brand/hero-world.png', savedOffline: false },
    ],
    leaderboard: [
      { id: 'lb-1', player: 'Michelle', gameId: 'quiz-master', gameTitle: 'UNIDENTIFIED Knowledge Challenge', score: 40, rewardCoins: 1000, achievedAt: '2026-12-08' },
      { id: 'lb-2', player: 'King_Daniel', gameId: 'orbital-reflex', gameTitle: 'Orbital Reflex', score: 1840, rewardCoins: 350, achievedAt: '2026-12-08' },
      { id: 'lb-3', player: 'Pretty_Mimi', gameId: 'orbital-reflex', gameTitle: 'Orbital Reflex', score: 1420, rewardCoins: 280, achievedAt: '2026-12-07' },
    ],
  };
}

let cachedDb: UnidentifiedDatabase | null = null;

export function loadDb(): UnidentifiedDatabase {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      cachedDb = JSON.parse(raw) as UnidentifiedDatabase;
      return cachedDb;
    } catch {
      // Fall back to fresh seed if corrupted
    }
  }
  cachedDb = buildSeedDatabase();
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: UnidentifiedDatabase): void {
  cachedDb = db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2));
  fs.renameSync(tmpFile, DB_FILE);
}

export function sanitizeUser(user: StoredUser): UserProfile {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}
