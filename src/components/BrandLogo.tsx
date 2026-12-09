import React from 'react';
import {
  BookOpen,
  Briefcase,
  Camera,
  CloudSun,
  Compass,
  FileText,
  Gamepad2,
  Globe,
  Landmark,
  MapPin,
  MessageCircle,
  Music,
  Newspaper,
  Package,
  Phone,
  Plane,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
  Video,
} from 'lucide-react';
import type { AppId } from '../types/unidentified';

export function UnidentifiedLogo({
  size = 64,
  animated = false,
  className = '',
}: {
  size?: number;
  animated?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {animated && (
        <div
          aria-hidden="true"
          className="absolute -inset-2 rounded-[28%] border border-red-600/35 animate-ring-breath pointer-events-none"
        />
      )}
      <img
        src="/assets/brand/unidentified-logo-icon.png"
        alt="UNIDENTIFIED official metallic U logo with red orbital ring"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover rounded-[22%] shadow-[0_8px_32px_rgba(220,38,38,0.28)] border border-white/15"
      />
    </div>
  );
}

const ICON_CONFIG: Record<
  AppId,
  { bg: string; icon: React.ComponentType<{ className?: string }>; glyphColor?: string }
> = {
  home: { bg: 'from-zinc-900 to-black', icon: Compass },
  'ui-store': { bg: 'from-sky-400 via-blue-500 to-indigo-600', icon: ShoppingBag },
  youtube: { bg: 'from-rose-500 via-red-500 to-red-600', icon: Play },
  tiktok: { bg: 'from-fuchsia-500 via-pink-500 to-cyan-400', icon: Video },
  instagram: { bg: 'from-amber-400 via-rose-500 to-purple-600', icon: Sparkles },
  facebook: { bg: 'from-sky-400 via-blue-500 to-blue-700', icon: Users },
  messages: { bg: 'from-lime-400 via-emerald-500 to-green-600', icon: MessageCircle },
  phone: { bg: 'from-emerald-400 via-green-500 to-teal-600', icon: Phone },
  bank: { bg: 'from-amber-400 via-orange-500 to-yellow-600', icon: Landmark },
  business: { bg: 'from-cyan-400 via-sky-500 to-indigo-600', icon: Briefcase },
  trading: { bg: 'from-teal-400 via-emerald-500 to-cyan-600', icon: TrendingUp },
  music: { bg: 'from-rose-400 via-pink-500 to-red-500', icon: Music },
  games: { bg: 'from-purple-400 via-violet-500 to-fuchsia-600', icon: Gamepad2 },
  uigpt: { bg: 'from-teal-400 via-emerald-500 to-sky-500', icon: Compass },
  settings: { bg: 'from-slate-200 via-zinc-300 to-slate-400', icon: Settings, glyphColor: 'text-slate-700' },
  maps: { bg: 'from-emerald-400 via-sky-400 to-amber-400', icon: MapPin },
  weather: { bg: 'from-sky-400 via-blue-500 to-cyan-500', icon: CloudSun },
  calendar: { bg: 'from-white via-zinc-50 to-zinc-100', icon: Compass, glyphColor: 'text-zinc-900' },
  notes: { bg: 'from-amber-300 via-yellow-400 to-orange-400', icon: FileText, glyphColor: 'text-amber-950' },
  news: { bg: 'from-rose-400 via-pink-500 to-orange-400', icon: Newspaper },
  market: { bg: 'from-orange-400 via-amber-500 to-rose-500', icon: ShoppingBag },
  travel: { bg: 'from-cyan-400 via-sky-500 to-blue-600', icon: Plane },
  delivery: { bg: 'from-amber-400 via-orange-500 to-red-500', icon: Package },
  learn: { bg: 'from-indigo-400 via-violet-500 to-purple-600', icon: BookOpen },
  world: { bg: 'from-pink-500 via-orange-400 to-amber-400', icon: Globe },
  camera: { bg: 'from-amber-200 via-rose-200 to-sky-300', icon: Camera, glyphColor: 'text-zinc-800' },
};

export function AppWorldIcon({
  appId,
  size = 'md',
}: {
  appId: AppId;
  size?: 'sm' | 'md' | 'lg';
}) {
  if (appId === 'home') {
    const px = size === 'sm' ? 32 : size === 'lg' ? 56 : 48;
    return <UnidentifiedLogo size={px} />;
  }

  const cfg = ICON_CONFIG[appId] || ICON_CONFIG.settings;
  const Icon = cfg.icon;
  const dims =
    size === 'sm'
      ? 'w-9 h-9 rounded-[11px]'
      : size === 'lg'
        ? 'w-14 h-14 rounded-[18px]'
        : 'w-12 h-12 rounded-[14px]';
  const iconDims = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-6 h-6';
  const glyphColor = cfg.glyphColor || 'text-white';

  return (
    <div
      className={`relative ${dims} bg-gradient-to-br ${cfg.bg} border border-white/25 shadow-[0_8px_18px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.45)] flex items-center justify-center shrink-0 overflow-hidden`}
    >
      {/* iPhone-style top specular gloss */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[48%] bg-gradient-to-b from-white/35 to-transparent pointer-events-none"
      />

      {appId === 'calendar' ? (
        <div className="relative z-10 w-full h-full flex flex-col items-center justify-between">
          <div className="w-full h-[30%] bg-gradient-to-r from-rose-500 to-red-500 flex items-center justify-center">
            <span className={`${size === 'sm' ? 'text-[6px]' : 'text-[8px]'} font-bold tracking-wider text-white`}>
              MON
            </span>
          </div>
          <span
            className={`font-display font-bold text-zinc-900 leading-none pb-1.5 ${
              size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-2xl' : 'text-lg'
            }`}
          >
            15
          </span>
        </div>
      ) : appId === 'weather' ? (
        <div className="relative z-10 flex items-center justify-center">
          <span
            aria-hidden="true"
            className={`rounded-full bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.8)] absolute -top-1 -right-1 ${
              size === 'sm' ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'
            }`}
          />
          <CloudSun className={`${iconDims} text-white drop-shadow`} />
        </div>
      ) : appId === 'uigpt' ? (
        <svg viewBox="0 0 24 24" className={`${iconDims} text-white relative z-10 drop-shadow-sm`} fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="7.5" className="text-amber-200" />
          <path d="M12 4.5v15M4.5 12h15M6.7 6.7l10.6 10.6M17.3 6.7 6.7 17.3" strokeLinecap="round" />
        </svg>
      ) : (
        <Icon className={`${iconDims} ${glyphColor} relative z-10 drop-shadow-sm`} />
      )}
    </div>
  );
}
