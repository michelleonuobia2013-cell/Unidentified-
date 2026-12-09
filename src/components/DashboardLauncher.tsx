import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Compass,
  Crown,
  Gamepad2,
  Grid,
  Home,
  LayoutGrid,
  Moon,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
  User as UserIcon,
  Wallet,
  X,
} from 'lucide-react';
import { AppWorldIcon, UnidentifiedLogo } from './BrandLogo';
import { apiFetch } from '../utils/api';
import { formatNgn } from '../utils/ecosystemLogic';
import type {
  AppId,
  AppWorldCategory,
  BankState,
  EcosystemAppItem,
  NotificationItem,
  UniversalSearchItem,
  UserProfile,
} from '../types/unidentified';

interface DashboardLauncherProps {
  user: UserProfile;
  apps: EcosystemAppItem[];
  bank: BankState | null;
  notifications: NotificationItem[];
  onOpenApp: (appId: AppId) => void;
  onToggleTheme: () => void;
  onMarkNotificationsRead: () => void;
}

const CATEGORIES: AppWorldCategory[] = [
  'All Apps',
  'Social',
  'Entertainment',
  'Finance & Business',
  'Productivity & Life',
];

const WORLD_SPOTLIGHTS: {
  title: string;
  subtitle: string;
  targetApp: AppId;
  image: string;
}[] = [
  {
    title: 'Social World',
    subtitle: 'Instagram, Facebook, TikTok & Messages',
    targetApp: 'instagram',
    image: '/assets/brand/insta-sunset.png',
  },
  {
    title: 'Gaming World',
    subtitle: 'Play Orbital Reflex & Quiz Master',
    targetApp: 'games',
    image: '/assets/brand/game-car.png',
  },
  {
    title: 'Entertainment World',
    subtitle: 'YouTube cinema & Music studio',
    targetApp: 'youtube',
    image: '/assets/brand/yt-featured.png',
  },
  {
    title: 'Financial World',
    subtitle: 'Bank ledger, U-Coins & Trading',
    targetApp: 'bank',
    image: '/assets/brand/supercar-showcase.png',
  },
];

export function DashboardLauncher({
  user,
  apps,
  bank,
  notifications,
  onOpenApp,
  onToggleTheme,
  onMarkNotificationsRead,
}: DashboardLauncherProps) {
  const [selectedCategory, setSelectedCategory] = useState<AppWorldCategory>('All Apps');
  const [mobileTab, setMobileTab] = useState<'home' | 'apps' | 'rewards' | 'profile'>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UniversalSearchItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await apiFetch<{ results: UniversalSearchItem[] }>(
          `/api/search?q=${encodeURIComponent(q)}`
        );
        setSearchResults(res.results);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const installedApps = apps.filter((a) => a.installed);
  const filteredApps = installedApps.filter(
    (app) => selectedCategory === 'All Apps' || app.category === selectedCategory
  );

  const quickLaunchIds: AppId[] = ['ui-store', 'games', 'music', 'uigpt'];
  const quickLaunchApps = quickLaunchIds
    .map((id) => apps.find((a) => a.id === id))
    .filter((a): a is EcosystemAppItem => Boolean(a));

  return (
    <div className="min-h-screen w-full flex bg-zinc-50 text-zinc-900 dark:bg-[#050507] dark:text-zinc-100">
      {/* DESKTOP & LAPTOP PERSISTENT SIDEBAR */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-zinc-200 dark:border-white/10 bg-white/95 dark:bg-[#08080c]/95 backdrop-blur-xl z-30">
        <div className="p-5 flex items-center gap-3 border-b border-zinc-200 dark:border-white/10">
          <UnidentifiedLogo size={40} />
          <div className="min-w-0">
            <div className="text-base font-bold tracking-tight u-silver-text truncate">
              UNIDENTIFIED
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
              Your World. Your Rules.
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Ecosystem categories">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl text-left text-sm font-medium transition-colors flex items-center justify-between ${
                  active
                    ? 'bg-red-600/15 text-red-700 dark:text-white border border-red-600/30'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <span className="truncate">{cat}</span>
                {active && <span className="w-1.5 h-1.5 rounded-full bg-red-500" aria-hidden="true" />}
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-zinc-200 dark:border-white/10">
            <div className="px-3.5 pb-2 text-xs font-medium text-zinc-500">
              Pinned Worlds
            </div>
            {(['ui-store', 'bank', 'messages', 'games', 'music', 'uigpt'] as AppId[]).map((id) => {
              const item = apps.find((a) => a.id === id);
              if (!item) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onOpenApp(id)}
                  className="w-full min-h-[42px] px-3 py-1.5 rounded-xl flex items-center gap-3 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                >
                  <AppWorldIcon appId={id} size="sm" />
                  <span className="truncate font-medium">{item.name}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="p-3 border-t border-zinc-200 dark:border-white/10 space-y-1.5">
          <button
            type="button"
            onClick={() => onOpenApp('settings')}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
          >
            <Settings className="w-4 h-4 text-zinc-400" />
            <span>Settings & Sessions</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT SHELL */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-24 lg:pb-10">
        {/* TOP HEADER BAR */}
        <header className="sticky top-0 z-20 border-b border-zinc-200 dark:border-white/10 bg-white/85 dark:bg-[#07070b]/85 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            {/* Profile identity */}
            <button
              type="button"
              onClick={() => onOpenApp('settings')}
              className="flex items-center gap-3 min-w-0 text-left rounded-xl p-1 hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
            >
              <img
                src={user.avatarUrl}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-red-500/40 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-sm sm:text-base truncate">
                    {user.displayName}
                  </span>
                  {user.tier === 'Premium' && (
                    <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-label="Premium Member" />
                  )}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate tabular-nums">
                  Level {user.level} · {user.tier}
                </div>
              </div>
            </button>

            {/* Universal Search (Desktop/Tablet) */}
            <div className="hidden md:block flex-1 max-w-md relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search UNIDENTIFIED ecosystem"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search apps, people, music, videos, places..."
                className="w-full min-h-[40px] pl-10 pr-9 rounded-xl bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-sm focus:outline-none focus:border-red-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-zinc-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-white dark:bg-[#0d0d13] border border-zinc-200 dark:border-white/15 shadow-2xl overflow-hidden z-40">
                  {searching ? (
                    <div className="p-4 text-xs text-zinc-400">Searching ecosystem...</div>
                  ) : searchResults.length === 0 ? (
                    <div className="p-4 text-xs text-zinc-400">
                      No matches found for &ldquo;{searchQuery}&rdquo;.
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 dark:divide-white/5">
                      {searchResults.map((res) => (
                        <button
                          key={res.id}
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            onOpenApp(res.targetAppId);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-zinc-50 dark:hover:bg-white/5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AppWorldIcon appId={res.targetAppId} size="sm" />
                            <div className="min-w-0">
                              <div className="text-sm font-medium truncate">{res.title}</div>
                              <div className="text-xs text-zinc-500 truncate">{res.subtitle}</div>
                            </div>
                          </div>
                          <span className="text-[11px] uppercase tracking-wider text-zinc-400 shrink-0">
                            {res.type}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Header Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label={user.settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                onClick={onToggleTheme}
                className="min-h-[42px] min-w-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-white/5 flex items-center justify-center hover:border-red-500/50 transition-colors"
              >
                {user.settings.theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-zinc-300" />
                ) : (
                  <Moon className="w-4 h-4 text-zinc-700" />
                )}
              </button>

              <div className="relative">
                <button
                  type="button"
                  aria-label="Open notifications"
                  onClick={() => setShowNotifs((s) => !s)}
                  className="min-h-[42px] min-w-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-white/5 flex items-center justify-center hover:border-red-500/50 transition-colors relative"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-[10px] font-bold text-white flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifs && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white dark:bg-[#0d0d13] border border-zinc-200 dark:border-white/15 shadow-2xl z-40 overflow-hidden">
                    <div className="px-4 py-3 border-b border-zinc-200 dark:border-white/10 flex items-center justify-between">
                      <span className="text-sm font-semibold">Notifications</span>
                      <button
                        type="button"
                        onClick={onMarkNotificationsRead}
                        className="text-xs text-red-500 hover:text-red-400 font-medium"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100 dark:divide-white/5">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setShowNotifs(false);
                            onOpenApp(n.appId);
                          }}
                          className={`w-full px-4 py-3 text-left hover:bg-zinc-50 dark:hover:bg-white/5 transition-colors ${
                            n.read ? 'opacity-70' : ''
                          }`}
                        >
                          <div className="text-sm font-medium">{n.title}</div>
                          <div className="text-xs text-zinc-500 mt-0.5">{n.body}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* MAIN WORKSPACE */}
        <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-8">
          {/* Mobile Search Input */}
          <div className="md:hidden relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search UNIDENTIFIED"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search UNIDENTIFIED..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-sm focus:outline-none focus:border-red-500"
            />
            {searchQuery.trim().length > 0 && (
              <div className="mt-2 rounded-2xl bg-white dark:bg-[#0d0d13] border border-zinc-200 dark:border-white/15 shadow-xl overflow-hidden">
                {searchResults.length === 0 ? (
                  <div className="p-3 text-xs text-zinc-400">No matches found.</div>
                ) : (
                  searchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        onOpenApp(res.targetAppId);
                      }}
                      className="w-full px-3.5 py-2.5 text-left flex items-center gap-3 border-b last:border-0 border-zinc-100 dark:border-white/5"
                    >
                      <AppWorldIcon appId={res.targetAppId} size="sm" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{res.title}</div>
                        <div className="text-xs text-zinc-500 truncate">{res.subtitle}</div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {mobileTab === 'rewards' ? (
            <section className="u-glass rounded-3xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold u-silver-text">Rewards & Virtual Wallet</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Virtual game and achievement rewards are separated from Bank ledger funds.
                  </p>
                </div>
                <Wallet className="w-6 h-6 text-red-500" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-black/30 border border-white/10">
                  <div className="text-xs text-zinc-400">U-Coins Balance</div>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {(bank?.virtualCoins ?? 0).toLocaleString()} U-Coins
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-black/30 border border-white/10">
                  <div className="text-xs text-zinc-400">Daily Check-in Streak</div>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {bank?.dailyStreak ?? 1} Days
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenApp('bank')}
                className="w-full min-h-[46px] rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold"
              >
                Open Bank & Virtual Wallet
              </button>
            </section>
          ) : mobileTab === 'profile' ? (
            <section className="u-glass rounded-3xl p-6 space-y-4">
              <div className="flex items-center gap-4">
                <img
                  src={user.avatarUrl}
                  alt={user.displayName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full object-cover border border-red-500/40"
                />
                <div>
                  <h2 className="text-xl font-bold">{user.displayName}</h2>
                  <p className="text-xs text-zinc-400">
                    @{user.username} · {user.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenApp('settings')}
                className="w-full min-h-[46px] rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold"
              >
                Manage Account, Sessions & Security
              </button>
            </section>
          ) : (
            <>
              {/* HERO + QUICK LAUNCH SPLIT */}
              {mobileTab === 'home' && (
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  <div className="lg:col-span-8 relative rounded-3xl overflow-hidden border border-zinc-200 dark:border-white/10 min-h-[220px] sm:min-h-[260px] shadow-xl">
                    <img
                      src="/assets/brand/hero-world.png"
                      alt="UNIDENTIFIED digital world"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover absolute inset-0"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/65 to-black/25" />
                    <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-between">
                      <div className="flex items-center gap-2.5 sm:gap-3">
                        <UnidentifiedLogo size={40} />
                        <span className="text-[10px] sm:text-xs tracking-[0.14em] sm:tracking-[0.2em] text-zinc-300 font-medium">
                          ONE APP · INFINITE POSSIBILITIES
                        </span>
                      </div>

                      <div className="max-w-lg mt-5 sm:mt-6 pr-2">
                        <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight leading-tight text-balance">
                          Welcome to UNIDENTIFIED
                        </h1>
                        <p className="mt-2 text-sm text-zinc-300">
                          Your World. Your Rules. Move seamlessly between independent social, entertainment, financial, and AI worlds under one identity.
                        </p>
                        <div className="mt-5 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onOpenApp('ui-store')}
                            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                          >
                            <span>Explore UI Store</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenApp('uigpt')}
                            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                          >
                            <span>Open UIGPT</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Launch & Financial Snapshot */}
                  <div className="lg:col-span-4 u-glass rounded-3xl p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="text-sm font-semibold tracking-tight">Quick Launch</h2>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">Core Modules</span>
                      </div>
                      <div className="grid grid-cols-4 lg:grid-cols-2 gap-3">
                        {quickLaunchApps.map((app) => (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => onOpenApp(app.id)}
                            className="p-2.5 rounded-2xl bg-zinc-100/80 dark:bg-white/5 hover:bg-zinc-200/70 dark:hover:bg-white/10 border border-zinc-200 dark:border-white/10 flex flex-col items-center gap-2 transition-all active:scale-[0.97]"
                          >
                            <AppWorldIcon appId={app.id} size="md" />
                            <span className="text-xs font-medium truncate w-full text-center">
                              {app.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenApp('bank')}
                      className="w-full p-3.5 rounded-2xl bg-black/40 border border-white/10 hover:border-red-500/40 text-left flex items-center justify-between transition-colors"
                    >
                      <div>
                        <div className="text-[11px] text-zinc-400">Sandbox Ledger · Virtual Wallet</div>
                        <div className="text-base font-bold font-mono tabular-nums text-white mt-0.5">
                          {formatNgn(bank?.sandboxBalanceNgn ?? 250750)} · {(bank?.virtualCoins ?? 1250).toLocaleString()} U
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-zinc-400 shrink-0" />
                    </button>
                  </div>
                </section>
              )}

              {/* CENTRAL APPLICATION LAUNCHER */}
              <section aria-labelledby="launcher-heading">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                  <div>
                    <h2 id="launcher-heading" className="text-xl font-bold tracking-tight">
                      Connected Applications
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {installedApps.length} installed modules · Single sign-on active across every world
                    </p>
                  </div>

                  {/* Interactive Category Filter Buttons */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {CATEGORIES.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-red-600 text-white'
                              : 'bg-zinc-200/70 dark:bg-white/5 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-300/70 dark:hover:bg-white/10'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-6 gap-3 sm:gap-4">
                  {filteredApps.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => onOpenApp(app.id)}
                      className="group p-3.5 rounded-2xl u-glass hover:border-red-500/45 transition-all flex flex-col items-center text-center gap-2.5 active:scale-[0.97]"
                    >
                      <div className="group-hover:scale-105 transition-transform">
                        <AppWorldIcon appId={app.id} size="lg" />
                      </div>
                      <div className="min-w-0 w-full">
                        <div className="text-xs sm:text-sm font-semibold truncate">
                          {app.name}
                        </div>
                        <div className="hidden sm:block text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                          {app.tagline}
                        </div>
                      </div>
                    </button>
                  ))}

                  {/* Shortcut to UI Store for uninstalled modules */}
                  <button
                    type="button"
                    onClick={() => onOpenApp('ui-store')}
                    className="p-3.5 rounded-2xl border border-dashed border-zinc-300 dark:border-white/20 hover:border-red-500/60 transition-colors flex flex-col items-center justify-center text-center gap-2 min-h-[112px]"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-zinc-200/60 dark:bg-white/5 flex items-center justify-center">
                      <LayoutGrid className="w-6 h-6 text-zinc-400" />
                    </div>
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-300">
                      Get More Apps
                    </span>
                  </button>
                </div>
              </section>

              {/* EXPLORE DIFFERENT WORLDS */}
              {mobileTab === 'home' && (
                <section aria-labelledby="worlds-heading">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 id="worlds-heading" className="text-xl font-bold tracking-tight">
                        Explore Different Worlds
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        Independent interfaces tailored to each domain
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenApp('ui-store')}
                      className="text-xs font-medium text-red-500 hover:text-red-400 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>View Directory</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {WORLD_SPOTLIGHTS.map((world) => (
                      <button
                        key={world.title}
                        type="button"
                        onClick={() => onOpenApp(world.targetApp)}
                        className="group relative h-44 rounded-2xl overflow-hidden border border-zinc-200 dark:border-white/10 text-left"
                      >
                        <img
                          src={world.image}
                          alt={world.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-4 flex flex-col justify-end">
                          <div className="text-base font-bold text-white">{world.title}</div>
                          <div className="text-xs text-zinc-300 mt-0.5">{world.subtitle}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>

      {/* MOBILE PORTRAIT BOTTOM DOCK (<= 15% height cap) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/90 dark:bg-[#08080d]/95 backdrop-blur-xl border-t border-zinc-200 dark:border-white/10 grid grid-cols-5 items-center px-2"
      >
        <button
          type="button"
          onClick={() => setMobileTab('home')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            mobileTab === 'home' ? 'text-red-500' : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('apps')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            mobileTab === 'apps' ? 'text-red-500' : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <Grid className="w-5 h-5" />
          <span>Apps</span>
        </button>

        <button
          type="button"
          aria-label="Open UIGPT Hub"
          onClick={() => onOpenApp('uigpt')}
          className="min-h-[44px] flex items-center justify-center"
        >
          <div className="-mt-2.5 p-1 rounded-2xl bg-[#08080d] border border-red-600/50 shadow-lg">
            <UnidentifiedLogo size={34} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('rewards')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            mobileTab === 'rewards' ? 'text-red-500' : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <Gamepad2 className="w-5 h-5" />
          <span>Rewards</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('profile')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            mobileTab === 'profile' ? 'text-red-500' : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <UserIcon className="w-5 h-5" />
          <span>Profile</span>
        </button>
      </nav>
    </div>
  );
}

export { Compass, Shield, Sparkles };
