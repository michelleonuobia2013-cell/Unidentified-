import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Moon, Settings, Sun } from 'lucide-react';
import { StartupAuthFlow } from './components/StartupAuthFlow';
import { DashboardLauncher } from './components/DashboardLauncher';
import { AppWorldIcon, UnidentifiedLogo } from './components/BrandLogo';
import { UIStoreApp } from './components/apps/UIStoreApp';
import { SettingsApp } from './components/apps/SettingsApp';
import { UIGPTApp } from './components/apps/UIGPTApp';
import { MusicApp, TikTokApp, YouTubeApp } from './components/apps/MediaApps';
import { FacebookApp, InstagramApp, MessagesApp, PhoneApp } from './components/apps/SocialApps';
import { BankApp, BusinessApp, TradingApp } from './components/apps/FinanceApps';
import { GamesApp } from './components/apps/GamesApp';
import {
  CalendarApp,
  CameraGalleryApp,
  MapsApp,
  ModuleWorldApp,
  NewsApp,
  NotesApp,
  WeatherApp,
} from './components/apps/UtilityApps';
import { apiFetch, setStoredSessionToken } from './utils/api';
import { formatNgn } from './utils/ecosystemLogic';
import type {
  AppId,
  BankState,
  EcosystemAppItem,
  NotificationItem,
  StartupStage,
  UserProfile,
} from './types/unidentified';

const FALLBACK_APP_TITLES: Record<AppId, { name: string; tagline: string }> = {
  home: { name: 'UNIDENTIFIED', tagline: 'One App. Infinite Possibilities.' },
  'ui-store': { name: 'UI Store', tagline: 'Discover, install & manage apps' },
  youtube: { name: 'YouTube', tagline: 'Video streaming & offline saves' },
  tiktok: { name: 'TikTok', tagline: 'Short-form vertical creator stream' },
  instagram: { name: 'Instagram', tagline: 'Stories, reels & creator feed' },
  facebook: { name: 'Facebook', tagline: 'Community groups & marketplace' },
  messages: { name: 'Messages', tagline: 'Private & group messaging' },
  phone: { name: 'Phone', tagline: 'VoIP dialer & smart contacts' },
  bank: { name: 'Bank & Wallet', tagline: 'Sandbox bank & virtual rewards' },
  business: { name: 'Business', tagline: 'Catalog, orders & merchant revenue' },
  trading: { name: 'Trading', tagline: 'Paper trading simulation desk' },
  music: { name: 'Music', tagline: 'Studio player & offline library' },
  games: { name: 'Games', tagline: 'Orbital Reflex, Quiz & leaderboards' },
  uigpt: { name: 'UIGPT', tagline: 'Assistant, writing & production brief' },
  settings: { name: 'Settings', tagline: 'Profile, privacy & active sessions' },
  maps: { name: 'Maps', tagline: 'Vector routes & city search' },
  weather: { name: 'Weather', tagline: 'Global forecast & conditions' },
  calendar: { name: 'Calendar', tagline: 'Schedule & cross-app reminders' },
  notes: { name: 'Notes & Cloud', tagline: 'Synced drafts & encrypted vault' },
  news: { name: 'News', tagline: 'Curated briefings & analysis' },
  market: { name: 'Market', tagline: 'Creator gear & signature store' },
  travel: { name: 'Travel', tagline: 'Flights, stays & itineraries' },
  delivery: { name: 'Delivery', tagline: 'Express courier & food slots' },
  learn: { name: 'Learn', tagline: 'Skills & technical courses' },
  world: { name: 'UNIDENTIFIED World', tagline: 'Virtual lounges & showcases' },
  camera: { name: 'Camera & Gallery', tagline: 'Synced media studio' },
};

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authStage, setAuthStage] = useState<StartupStage>('startup');
  const [activeApp, setActiveApp] = useState<AppId>('home');
  const [apps, setApps] = useState<EcosystemAppItem[]>([]);
  const [bank, setBank] = useState<BankState | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const loadEcosystemData = useCallback(async () => {
    const [appsRes, bankRes, notifRes] = await Promise.all([
      apiFetch<{ apps: EcosystemAppItem[] }>('/api/apps'),
      apiFetch<{ bank: BankState }>('/api/bank'),
      apiFetch<{ notifications: NotificationItem[] }>('/api/notifications'),
    ]);
    setApps(appsRes.apps);
    setBank(bankRes.bank);
    setNotifications(notifRes.notifications);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    async function bootstrap() {
      try {
        const me = await apiFetch<{ authenticated: boolean; user: UserProfile | null }>('/api/auth/me');
        if (cancelled) return;
        if (me.authenticated && me.user) {
          setUser(me.user);
          await loadEcosystemData();
          if (!cancelled) {
            setAuthStage(me.user.onboardingCompleted ? 'dashboard' : 'onboarding');
          }
          return;
        }
      } catch {
        // Not signed in yet
      }

      if (autostart && !cancelled) {
        try {
          const demo = await apiFetch<{ user: UserProfile }>('/api/auth/demo-signin', {
            method: 'POST',
          });
          if (cancelled) return;
          setUser(demo.user);
          await loadEcosystemData();
          if (!cancelled) {
            setAuthStage('dashboard');
          }
          return;
        } catch {
          // Fall through to normal startup flow
        }
      }

      if (!cancelled) {
        setAuthStage('startup');
      }
    }

    bootstrap().finally(() => {
      if (!cancelled) setBooting(false);
    });

    return () => {
      cancelled = true;
    };
  }, [loadEcosystemData]);

  // Apply theme, reduced motion, and typography accessibility settings
  useEffect(() => {
    const isDark = user ? user.settings.theme === 'dark' : true;
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.fontSize = user?.settings.largeText ? '17px' : '';
    document.documentElement.classList.toggle('reduce-motion', Boolean(user?.settings.reducedMotion));
  }, [user]);

  const handleAuthComplete = useCallback(async (authedUser: UserProfile) => {
    setUser(authedUser);
    await loadEcosystemData();
    setAuthStage('dashboard');
    setActiveApp('home');
  }, [loadEcosystemData]);

  async function handleToggleTheme() {
    if (!user) return;
    const nextTheme = user.settings.theme === 'dark' ? 'light' : 'dark';
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/account/settings', {
        method: 'PATCH',
        body: JSON.stringify({ theme: nextTheme }),
      });
      setUser(res.user);
    } catch {
      // Ignore transient theme save error
    }
  }

  async function handleMarkNotificationsRead() {
    try {
      const res = await apiFetch<{ notifications: NotificationItem[] }>('/api/notifications/read-all', {
        method: 'POST',
      });
      setNotifications(res.notifications);
    } catch {
      // Ignore
    }
  }

  async function handleSignOut() {
    try {
      await apiFetch('/api/auth/signout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    }
    setStoredSessionToken(null);
    setUser(null);
    setApps([]);
    setBank(null);
    setNotifications([]);
    setActiveApp('home');
    setAuthStage('auth');
  }

  if (booting) {
    return (
      <div className="min-h-screen w-full bg-[#050507] text-zinc-100 flex flex-col items-center justify-center gap-4">
        <UnidentifiedLogo size={72} animated />
        <div className="text-sm font-medium tracking-[0.22em] text-zinc-400">UNIDENTIFIED</div>
      </div>
    );
  }

  if (!user || authStage !== 'dashboard') {
    return (
      <StartupAuthFlow
        initialStage={authStage}
        initialUser={user}
        onComplete={handleAuthComplete}
      />
    );
  }

  if (activeApp === 'home') {
    return (
      <DashboardLauncher
        user={user}
        apps={apps}
        bank={bank}
        notifications={notifications}
        onOpenApp={(id) => setActiveApp(id)}
        onToggleTheme={handleToggleTheme}
        onMarkNotificationsRead={handleMarkNotificationsRead}
      />
    );
  }

  const activeMeta = apps.find((a) => a.id === activeApp) || FALLBACK_APP_TITLES[activeApp];

  return (
    <div className="min-h-screen w-full bg-zinc-50 text-zinc-900 dark:bg-[#050507] dark:text-zinc-100 flex flex-col">
      {/* CONNECTED APP WORLD SHELL HEADER */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-white/10 bg-white/90 dark:bg-[#08080c]/95 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveApp('home')}
              className="min-h-[42px] px-3.5 rounded-xl bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 border border-zinc-200 dark:border-white/10 text-sm font-medium inline-flex items-center gap-2 shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>

            <AppWorldIcon appId={activeApp} size="sm" />

            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold truncate">
                {activeMeta?.name || 'UNIDENTIFIED App'}
              </h1>
              <p className="hidden sm:block text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {activeMeta?.tagline || 'Connected ecosystem world'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {bank && activeApp !== 'bank' && (
              <button
                type="button"
                onClick={() => setActiveApp('bank')}
                className="hidden md:inline-flex min-h-[40px] px-3.5 rounded-xl bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 items-center gap-2 text-xs font-mono font-semibold tabular-nums hover:border-red-500/40 transition-colors"
              >
                <span>{formatNgn(bank.sandboxBalanceNgn)}</span>
                <span className="text-zinc-400">·</span>
                <span className="text-amber-500">{bank.virtualCoins.toLocaleString()} U</span>
              </button>
            )}

            <button
              type="button"
              aria-label={user.settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={handleToggleTheme}
              className="min-h-[42px] min-w-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-white/5 flex items-center justify-center hover:border-red-500/40"
            >
              {user.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4 text-zinc-300" />
              ) : (
                <Moon className="w-4 h-4 text-zinc-700" />
              )}
            </button>

            {activeApp !== 'settings' && (
              <button
                type="button"
                aria-label="Open Settings"
                onClick={() => setActiveApp('settings')}
                className="min-h-[42px] min-w-[42px] rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-white/5 flex items-center justify-center hover:border-red-500/40"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ACTIVE APP WORLD CONTENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeApp === 'ui-store' && (
          <UIStoreApp
            apps={apps}
            onAppsChange={(next) => setApps(next)}
            onOpenApp={(id) => setActiveApp(id)}
          />
        )}
        {activeApp === 'youtube' && <YouTubeApp />}
        {activeApp === 'tiktok' && <TikTokApp />}
        {activeApp === 'instagram' && <InstagramApp />}
        {activeApp === 'facebook' && <FacebookApp />}
        {activeApp === 'messages' && <MessagesApp />}
        {activeApp === 'phone' && <PhoneApp />}
        {activeApp === 'bank' && bank && (
          <BankApp bank={bank} onBankUpdated={(next) => setBank(next)} />
        )}
        {activeApp === 'business' && <BusinessApp />}
        {activeApp === 'trading' && <TradingApp />}
        {activeApp === 'music' && <MusicApp />}
        {activeApp === 'games' && (
          <GamesApp onBankUpdated={(next) => setBank(next)} />
        )}
        {activeApp === 'uigpt' && <UIGPTApp userName={user.displayName} />}
        {activeApp === 'settings' && (
          <SettingsApp
            user={user}
            onUserUpdated={(next) => setUser(next)}
            onSignOut={handleSignOut}
          />
        )}
        {activeApp === 'maps' && <MapsApp />}
        {activeApp === 'weather' && <WeatherApp />}
        {activeApp === 'calendar' && <CalendarApp />}
        {activeApp === 'notes' && <NotesApp />}
        {activeApp === 'news' && <NewsApp />}
        {activeApp === 'camera' && <CameraGalleryApp />}
        {(activeApp === 'market' ||
          activeApp === 'travel' ||
          activeApp === 'delivery' ||
          activeApp === 'learn' ||
          activeApp === 'world') && <ModuleWorldApp appId={activeApp} />}
      </main>
    </div>
  );
}
