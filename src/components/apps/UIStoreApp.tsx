import React, { useState } from 'react';
import { CheckCircle2, Download, Search, Star, Trash2 } from 'lucide-react';
import { AppWorldIcon } from '../BrandLogo';
import { apiFetch } from '../../utils/api';
import type { AppId, EcosystemAppItem } from '../../types/unidentified';

interface UIStoreAppProps {
  apps: EcosystemAppItem[];
  onAppsChange: (apps: EcosystemAppItem[]) => void;
  onOpenApp: (appId: AppId) => void;
}

export function UIStoreApp({ apps, onAppsChange, onOpenApp }: UIStoreAppProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'installed' | 'available' | 'updates'>('all');
  const [selectedAppId, setSelectedAppId] = useState<AppId | null>(null);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibleApps = apps.filter((a) => {
    const matchesQ =
      !query.trim() ||
      a.name.toLowerCase().includes(query.toLowerCase()) ||
      a.tagline.toLowerCase().includes(query.toLowerCase()) ||
      a.category.toLowerCase().includes(query.toLowerCase());
    if (!matchesQ) return false;
    if (filter === 'installed') return a.installed;
    if (filter === 'available') return !a.installed;
    if (filter === 'updates') return Boolean(a.updateAvailable);
    return true;
  });

  const detailApp = apps.find((a) => a.id === selectedAppId) || null;

  async function handleInstall(appId: AppId) {
    setBusyId(appId);
    setError(null);
    try {
      const res = await apiFetch<{ apps: EcosystemAppItem[] }>(`/api/apps/${appId}/install`, {
        method: 'POST',
      });
      onAppsChange(res.apps);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Installation failed.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleUninstall(appId: AppId) {
    setBusyId(appId);
    setError(null);
    try {
      const res = await apiFetch<{ apps: EcosystemAppItem[] }>(`/api/apps/${appId}/uninstall`, {
        method: 'POST',
      });
      onAppsChange(res.apps);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Uninstall failed.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!detailApp) return;
    setBusyId(detailApp.id);
    setError(null);
    try {
      const res = await apiFetch<{ app: EcosystemAppItem }>(`/api/apps/${detailApp.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ rating: reviewRating, comment: reviewText }),
      });
      onAppsChange(apps.map((a) => (a.id === res.app.id ? res.app : a)));
      setReviewText('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not post review.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Store Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-blue-950 via-indigo-950 to-zinc-950 border border-blue-500/25 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="text-xs font-medium tracking-wider uppercase text-blue-300">
            UI Store Marketplace
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Discover & Manage Ecosystem Modules
          </h2>
          <p className="text-sm text-zinc-300 mt-1.5 max-w-xl">
            Install new worlds like UNIDENTIFIED Travel, Learn, Market, Delivery, and Virtual City, or manage updates and community reviews.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search store modules..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-blue-400"
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-sm">
          {error}
        </div>
      )}

      {/* Store Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            ['all', 'All Modules'],
            ['installed', 'Installed'],
            ['available', 'Get New Apps'],
            ['updates', 'Updates'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              filter === key
                ? 'bg-blue-600 text-white'
                : 'bg-zinc-200 dark:bg-white/5 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-white/10'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Store Grid + Optional Detail Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={detailApp ? 'lg:col-span-7 space-y-3' : 'lg:col-span-12 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'}>
          {visibleApps.map((app) => (
            <div
              key={app.id}
              className="u-glass rounded-2xl p-4 flex items-center justify-between gap-4 hover:border-blue-500/40 transition-colors"
            >
              <button
                type="button"
                onClick={() => setSelectedAppId(app.id)}
                className="flex items-center gap-3.5 min-w-0 text-left flex-1"
              >
                <AppWorldIcon appId={app.id} size="md" />
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate">{app.name}</div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {app.category} · v{app.version} · {app.sizeMb} MB
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-amber-400 mt-0.5 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span>{app.rating.toFixed(1)}</span>
                    <span className="text-zinc-500">({app.reviewCount.toLocaleString()})</span>
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                {app.installed ? (
                  <>
                    <button
                      type="button"
                      aria-label={`Open ${app.name}`}
                      onClick={() => onOpenApp(app.id)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                    >
                      Open
                    </button>
                    {!app.featuredInCore && (
                      <button
                        type="button"
                        aria-label={`Uninstall ${app.name}`}
                        disabled={busyId === app.id}
                        onClick={() => handleUninstall(app.id)}
                        className="min-h-[38px] min-w-[38px] rounded-xl bg-white/5 hover:bg-red-600/20 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    aria-label={`Install ${app.name}`}
                    disabled={busyId === app.id}
                    onClick={() => handleInstall(app.id)}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{busyId === app.id ? 'Installing...' : 'Install'}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {detailApp && (
          <div className="lg:col-span-5 u-glass rounded-3xl p-6 space-y-5 h-fit sticky top-24">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <AppWorldIcon appId={detailApp.id} size="lg" />
                <div>
                  <h3 className="text-xl font-bold">{detailApp.name}</h3>
                  <p className="text-xs text-zinc-400">{detailApp.developer}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppId(null)}
                className="text-xs text-zinc-400 hover:text-white px-2 py-1"
              >
                Close
              </button>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">{detailApp.description}</p>

            <div className="flex items-center justify-between text-xs text-zinc-400 border-y border-white/10 py-3 tabular-nums">
              <span>Version {detailApp.version}</span>
              <span>{detailApp.sizeMb} MB</span>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {detailApp.installed ? 'Installed' : 'Verified Package'}
              </span>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-3">
              <div className="text-sm font-semibold">Write a Review</div>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => setReviewRating(star)}
                    className="p-1"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= reviewRating ? 'text-amber-400 fill-amber-400' : 'text-zinc-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your experience with this module..."
                className="w-full rounded-xl bg-black/40 border border-white/15 p-3 text-sm focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={busyId === detailApp.id}
                className="min-h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
              >
                Submit Review
              </button>
            </form>

            {detailApp.reviews.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <div className="text-xs font-semibold text-zinc-400">Recent Reviews</div>
                {detailApp.reviews.map((r) => (
                  <div key={r.id} className="p-3 rounded-xl bg-black/30 border border-white/5 text-xs">
                    <div className="flex items-center justify-between font-medium">
                      <span>{r.author}</span>
                      <span className="text-amber-400">{r.rating}/5</span>
                    </div>
                    <p className="text-zinc-400 mt-1">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
