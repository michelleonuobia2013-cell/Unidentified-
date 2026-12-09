import type {
  EcosystemAppItem,
  MarketTicker,
  MusicTrack,
  TradingPosition,
  UniversalSearchItem,
  VideoItem,
} from '../types/unidentified';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateEmail(email: string): ValidationResult {
  const trimmed = email.trim();
  if (!trimmed) return { valid: false, error: 'Email address is required.' };
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!pattern.test(trimmed)) {
    return { valid: false, error: 'Enter a valid email address.' };
  }
  return { valid: true };
}

export function validateUsername(username: string): ValidationResult {
  const trimmed = username.trim();
  if (trimmed.length < 3 || trimmed.length > 24) {
    return { valid: false, error: 'Username must be between 3 and 24 characters.' };
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(trimmed)) {
    return { valid: false, error: 'Username may only use letters, numbers, dots, underscores, or hyphens.' };
  }
  return { valid: true };
}

export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too Short' | 'Weak' | 'Fair' | 'Strong' | 'Elite';
  valid: boolean;
  error?: string;
} {
  if (password.length < 8) {
    return { score: 0, label: 'Too Short', valid: false, error: 'Password must be at least 8 characters.' };
  }
  let checks = 0;
  if (/[a-z]/.test(password)) checks++;
  if (/[A-Z]/.test(password)) checks++;
  if (/[0-9]/.test(password)) checks++;
  if (/[^a-zA-Z0-9]/.test(password)) checks++;

  if (checks <= 1) return { score: 1, label: 'Weak', valid: false, error: 'Mix uppercase, lowercase, numbers, or symbols.' };
  if (checks === 2) return { score: 2, label: 'Fair', valid: true };
  if (checks === 3) return { score: 3, label: 'Strong', valid: true };
  return { score: 4, label: 'Elite', valid: true };
}

function round2(n: number): number {
  return Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100) / 100;
}

export function computeTransferResult(params: {
  currentBalance: number;
  amount: number;
  recipient: string;
}): { ok: true; nextBalance: number; normalizedAmount: number } | { ok: false; error: string } {
  const { currentBalance, amount, recipient } = params;
  if (!recipient.trim()) {
    return { ok: false, error: 'Recipient name or account identifier is required.' };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Transfer amount must be greater than zero.' };
  }
  const normalizedAmount = round2(amount);
  if (normalizedAmount > currentBalance) {
    return { ok: false, error: 'Insufficient ledger balance for this transfer.' };
  }
  const nextBalance = round2(currentBalance - normalizedAmount);
  return { ok: true, nextBalance, normalizedAmount };
}

export function calculatePaperPortfolioMetrics(
  positions: TradingPosition[],
  tickers: MarketTicker[]
): { totalExposureUsd: number; unrealizedPnlUsd: number } {
  const priceMap = new Map(tickers.map((t) => [t.symbol, t.priceUsd]));
  let totalExposureUsd = 0;
  let unrealizedPnlUsd = 0;

  for (const pos of positions) {
    const markPrice = priceMap.get(pos.symbol) ?? pos.entryPriceUsd;
    const notional = pos.quantity * markPrice;
    totalExposureUsd += notional;
    const direction = pos.side === 'buy' ? 1 : -1;
    unrealizedPnlUsd += (markPrice - pos.entryPriceUsd) * pos.quantity * direction;
  }

  return {
    totalExposureUsd: round2(totalExposureUsd),
    unrealizedPnlUsd: round2(unrealizedPnlUsd),
  };
}

export function scoreQuizAnswers(
  selectedAnswers: Record<number, number>,
  correctIndices: number[]
): { correctCount: number; total: number; percentage: number; coinsEarned: number } {
  const total = correctIndices.length;
  if (total === 0) {
    return { correctCount: 0, total: 0, percentage: 0, coinsEarned: 0 };
  }
  let correctCount = 0;
  correctIndices.forEach((correctIdx, qIdx) => {
    if (selectedAnswers[qIdx] === correctIdx) {
      correctCount++;
    }
  });
  const percentage = Math.round((correctCount / total) * 100);
  const baseCoins = correctCount * 25;
  const bonus = correctCount === total ? 250 : 0;
  return {
    correctCount,
    total,
    percentage,
    coinsEarned: baseCoins + bonus,
  };
}

export function isRecoveryTokenValid(expiresAtIso: string, nowMs: number = Date.now()): boolean {
  const expiry = Date.parse(expiresAtIso);
  if (Number.isNaN(expiry)) return false;
  return nowMs <= expiry;
}

export function buildUniversalSearchResults(params: {
  query: string;
  apps: EcosystemAppItem[];
  videos: VideoItem[];
  tracks: MusicTrack[];
  contacts: { id: string; name: string; handle: string }[];
  products: { id: string; name: string; category: string }[];
}): UniversalSearchItem[] {
  const q = params.query.trim().toLowerCase();
  if (!q) return [];

  const results: { item: UniversalSearchItem; score: number }[] = [];

  const scoreText = (title: string, extra: string): number => {
    const t = title.toLowerCase();
    const e = extra.toLowerCase();
    if (t === q) return 100;
    if (t.startsWith(q)) return 85;
    if (t.includes(q)) return 70;
    if (e.includes(q)) return 50;
    return 0;
  };

  for (const app of params.apps) {
    const s = scoreText(app.name, `${app.tagline} ${app.category}`);
    if (s > 0) {
      results.push({
        score: s + 10,
        item: {
          id: `app-${app.id}`,
          type: 'app',
          title: app.name,
          subtitle: `${app.category} · ${app.tagline}`,
          targetAppId: app.id,
        },
      });
    }
  }

  for (const contact of params.contacts) {
    const s = scoreText(contact.name, contact.handle);
    if (s > 0) {
      results.push({
        score: s,
        item: {
          id: `person-${contact.id}`,
          type: 'person',
          title: contact.name,
          subtitle: `${contact.handle} · Messages & Phone`,
          targetAppId: 'messages',
        },
      });
    }
  }

  for (const video of params.videos) {
    const s = scoreText(video.title, `${video.channel} ${video.category}`);
    if (s > 0) {
      results.push({
        score: s,
        item: {
          id: `video-${video.id}`,
          type: 'video',
          title: video.title,
          subtitle: `${video.channel} · ${video.duration}`,
          targetAppId: 'youtube',
        },
      });
    }
  }

  for (const track of params.tracks) {
    const s = scoreText(track.title, `${track.artist} ${track.genre}`);
    if (s > 0) {
      results.push({
        score: s,
        item: {
          id: `music-${track.id}`,
          type: 'music',
          title: track.title,
          subtitle: `${track.artist} · ${track.album}`,
          targetAppId: 'music',
        },
      });
    }
  }

  for (const prod of params.products) {
    const s = scoreText(prod.name, prod.category);
    if (s > 0) {
      results.push({
        score: s,
        item: {
          id: `prod-${prod.id}`,
          type: 'product',
          title: prod.name,
          subtitle: `${prod.category} · Business & Market`,
          targetAppId: 'business',
        },
      });
    }
  }

  const locations = [
    { id: 'loc-lagos', name: 'Victoria Island, Lagos', sub: '28°C Partly Cloudy · Maps & Weather', app: 'maps' as const },
    { id: 'loc-london', name: 'Canary Wharf, London', sub: '11°C Clear · Travel & Maps', app: 'maps' as const },
    { id: 'loc-dubai', name: 'Downtown Dubai', sub: '26°C Sunny · Travel Hub', app: 'travel' as const },
  ];
  for (const loc of locations) {
    const s = scoreText(loc.name, loc.sub);
    if (s > 0) {
      results.push({
        score: s,
        item: {
          id: loc.id,
          type: 'location',
          title: loc.name,
          subtitle: loc.sub,
          targetAppId: loc.app,
        },
      });
    }
  }

  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((r) => r.item);
}

export function formatNgn(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
