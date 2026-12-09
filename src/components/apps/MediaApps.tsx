import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Download,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Search,
  Share2,
  SkipBack,
  SkipForward,
  ThumbsUp,
  Volume2,
} from 'lucide-react';
import { apiFetch } from '../../utils/api';
import type { MusicTrack, ShortVideoItem, VideoItem } from '../../types/unidentified';

/* ================= YOUTUBE ================= */
export function YouTubeApp() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [category, setCategory] = useState<'All' | VideoItem['category']>('All');
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string>('vid-1');
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(22);
  const [commentText, setCommentText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ videos: VideoItem[] }>('/api/media/youtube')
      .then((res) => {
        setVideos(res.videos);
        if (res.videos[0]) setActiveId(res.videos[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setProgress((p) => (p >= 100 ? 0 : p + 1));
    }, 500);
    return () => window.clearInterval(t);
  }, [playing]);

  const filtered = videos.filter((v) => {
    if (category !== 'All' && v.category !== category) return false;
    if (query.trim() && !`${v.title} ${v.channel}`.toLowerCase().includes(query.toLowerCase())) {
      return false;
    }
    return true;
  });
  const activeVideo = videos.find((v) => v.id === activeId) || filtered[0] || null;

  async function handleComment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeVideo || !commentText.trim()) return;
    setError(null);
    try {
      const res = await apiFetch<{ video: VideoItem }>(`/api/media/youtube/${activeVideo.id}/comment`, {
        method: 'POST',
        body: JSON.stringify({ text: commentText }),
      });
      setVideos((prev) => prev.map((v) => (v.id === res.video.id ? res.video : v)));
      setCommentText('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not post comment.');
    }
  }

  async function handleToggleOffline(video: VideoItem) {
    setError(null);
    try {
      const res = await apiFetch<{ video: VideoItem }>(`/api/media/youtube/${video.id}/offline`, {
        method: 'POST',
      });
      setVideos((prev) => prev.map((v) => (v.id === res.video.id ? res.video : v)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Offline save denied.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(['All', 'Live', 'Music', 'Gaming', 'Tech'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-medium whitespace-nowrap ${
                category === cat
                  ? 'bg-red-600 text-white'
                  : 'bg-zinc-200 dark:bg-white/5 text-zinc-700 dark:text-zinc-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search YouTube..."
            className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-black/40 border border-white/15 text-sm"
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-xs">
          {error}
        </div>
      )}

      {activeVideo && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            {/* Cinema Stage Player */}
            <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-black aspect-video">
              <img
                src={activeVideo.thumbnail}
                alt={activeVideo.title}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover transition-transform duration-700 ${
                  playing ? 'scale-105' : 'scale-100'
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <button
                    type="button"
                    aria-label={playing ? 'Pause video' : 'Play video'}
                    onClick={() => setPlaying((p) => !p)}
                    className="min-h-[44px] px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold inline-flex items-center gap-2"
                  >
                    {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{playing ? 'Pause Stream' : 'Play Stream'}</span>
                  </button>
                  <span className="font-mono text-xs text-zinc-300 tabular-nums">
                    {activeVideo.duration}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Video playback progress"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(e) => setProgress(Number(e.target.value))}
                  className="w-full accent-red-600 cursor-pointer"
                />
              </div>
            </div>

            <div className="u-glass rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{activeVideo.title}</h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {activeVideo.channel} · {activeVideo.views}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-400 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white/5">
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{activeVideo.likes.toLocaleString()}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleOffline(activeVideo)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border ${
                      activeVideo.savedOffline
                        ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-white/5 border-white/15 text-zinc-200 hover:bg-white/10'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {activeVideo.savedOffline
                        ? 'Saved Offline'
                        : activeVideo.offlinePermitted
                          ? 'Save Offline'
                          : 'Offline Restricted'}
                    </span>
                  </button>
                </div>
              </div>

              <p className="text-sm text-zinc-300">{activeVideo.description}</p>

              <form onSubmit={handleComment} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-black/40 border border-white/15 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
                >
                  Comment
                </button>
              </form>

              <div className="space-y-2.5">
                {activeVideo.comments.map((c) => (
                  <div key={c.id} className="p-3 rounded-xl bg-black/30 border border-white/5 text-xs">
                    <div className="font-semibold">
                      {c.author} <span className="text-zinc-500 font-normal">· {c.createdAt}</span>
                    </div>
                    <p className="text-zinc-300 mt-1">{c.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-400">Up Next</h3>
            {filtered.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setActiveId(v.id);
                  setPlaying(true);
                  setProgress(0);
                }}
                className={`w-full p-2.5 rounded-2xl border text-left flex gap-3 transition-colors ${
                  v.id === activeVideo.id
                    ? 'bg-red-600/15 border-red-500/40'
                    : 'u-glass hover:border-white/25'
                }`}
              >
                <img
                  src={v.thumbnail}
                  alt={v.title}
                  referrerPolicy="no-referrer"
                  className="w-28 h-16 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold line-clamp-2">{v.title}</div>
                  <div className="text-[11px] text-zinc-400 mt-1 truncate">
                    {v.channel} · {v.duration}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= TIKTOK ================= */
export function TikTokApp() {
  const [shorts, setShorts] = useState<ShortVideoItem[]>([]);
  const [index, setIndex] = useState(0);
  const [comment, setComment] = useState('');

  useEffect(() => {
    apiFetch<{ shorts: ShortVideoItem[] }>('/api/media/tiktok')
      .then((res) => setShorts(res.shorts))
      .catch(() => {});
  }, []);

  const current = shorts[index] || null;

  async function toggleLike() {
    if (!current) return;
    const res = await apiFetch<{ short: ShortVideoItem }>(`/api/media/tiktok/${current.id}/like`, {
      method: 'POST',
    });
    setShorts((prev) => prev.map((s) => (s.id === res.short.id ? res.short : s)));
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!current || !comment.trim()) return;
    const res = await apiFetch<{ short: ShortVideoItem }>(
      `/api/media/tiktok/${current.id}/comment`,
      {
        method: 'POST',
        body: JSON.stringify({ text: comment }),
      }
    );
    setShorts((prev) => prev.map((s) => (s.id === res.short.id ? res.short : s)));
    setComment('');
  }

  if (!current) {
    return <div className="text-sm text-zinc-400">Loading short video feed...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
      <div className="md:col-span-7 flex justify-center">
        <div className="relative w-full max-w-[360px] h-[580px] rounded-3xl overflow-hidden border border-white/15 bg-black shadow-2xl">
          <img
            src={current.thumbnail}
            alt={current.caption}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/40" />

          <div className="absolute top-4 inset-x-4 flex items-center justify-between text-xs font-semibold text-white">
            <span>Following · For You</span>
            <span className="font-mono text-zinc-300">
              {index + 1} / {shorts.length}
            </span>
          </div>

          <div className="absolute right-3 bottom-24 flex flex-col gap-4 items-center">
            <button
              type="button"
              onClick={toggleLike}
              aria-label="Like short video"
              className="flex flex-col items-center gap-1 text-white"
            >
              <div className="w-11 h-11 rounded-full bg-black/60 border border-white/15 flex items-center justify-center">
                <Heart
                  className={`w-5 h-5 ${current.likedByMe ? 'fill-red-500 text-red-500' : 'text-white'}`}
                />
              </div>
              <span className="text-[11px] tabular-nums">{current.likes.toLocaleString()}</span>
            </button>

            <div className="flex flex-col items-center gap-1 text-white">
              <div className="w-11 h-11 rounded-full bg-black/60 border border-white/15 flex items-center justify-center">
                <MessageCircle className="w-5 h-5" />
              </div>
              <span className="text-[11px] tabular-nums">{current.comments.length}</span>
            </div>

            <div className="flex flex-col items-center gap-1 text-white">
              <div className="w-11 h-11 rounded-full bg-black/60 border border-white/15 flex items-center justify-center">
                <Share2 className="w-5 h-5" />
              </div>
              <span className="text-[11px] tabular-nums">{current.shares.toLocaleString()}</span>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 p-5 pr-16 text-white">
            <div className="font-bold text-sm">{current.handle}</div>
            <p className="text-xs text-zinc-200 mt-1">{current.caption}</p>
            <div className="text-[11px] text-zinc-400 mt-2 truncate">
              Sound: {current.soundTitle}
            </div>
          </div>
        </div>
      </div>

      <div className="md:col-span-5 u-glass rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">Feed Controls & Comments</h3>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Previous video"
              onClick={() => setIndex((i) => (i - 1 + shorts.length) % shorts.length)}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 flex items-center justify-center"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next video"
              onClick={() => setIndex((i) => (i + 1) % shorts.length)}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 flex items-center justify-center"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={submitComment} className="flex gap-2">
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Write a comment..."
            className="flex-1 min-h-[42px] px-3 rounded-xl bg-black/40 border border-white/15 text-sm"
          />
          <button
            type="submit"
            className="min-h-[42px] px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
          >
            Post
          </button>
        </form>

        <div className="space-y-2.5 max-h-80 overflow-y-auto">
          {current.comments.length === 0 ? (
            <div className="text-xs text-zinc-500">No comments yet. Start the conversation.</div>
          ) : (
            current.comments.map((c) => (
              <div key={c.id} className="p-3 rounded-xl bg-black/30 border border-white/5 text-xs">
                <span className="font-semibold">{c.author}</span>{' '}
                <span className="text-zinc-500">· {c.createdAt}</span>
                <p className="text-zinc-300 mt-1">{c.text}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ================= MUSIC (REAL WEB AUDIO ENGINE) ================= */
export function MusicApp() {
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [activeId, setActiveId] = useState<string>('trk-1');
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [query, setQuery] = useState('');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const loopTimerRef = useRef<number | null>(null);

  useEffect(() => {
    apiFetch<{ tracks: MusicTrack[] }>('/api/music')
      .then((res) => {
        setTracks(res.tracks);
        if (res.tracks[0]) setActiveId(res.tracks[0].id);
      })
      .catch(() => {});
    return () => {
      if (loopTimerRef.current) window.clearInterval(loopTimerRef.current);
      if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
    };
  }, []);

  const filtered = tracks.filter(
    (t) =>
      !query.trim() ||
      `${t.title} ${t.artist} ${t.genre}`.toLowerCase().includes(query.toLowerCase())
  );
  const current = tracks.find((t) => t.id === activeId) || tracks[0] || null;

  // Web Audio gentle harmonic synth playback
  useEffect(() => {
    if (!isPlaying || !current) {
      if (loopTimerRef.current) {
        window.clearInterval(loopTimerRef.current);
        loopTimerRef.current = null;
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audioCtxRef.current && AudioCtx) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    let step = 0;
    const intervals = [1, 1.25, 1.5, 1.875];
    const playStep = () => {
      setElapsedSec((prev) => (prev + 1 >= current.durationSec ? 0 : prev + 1));
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(current.rootFreq * intervals[step % intervals.length], now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.05, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.9);
      step++;
    };

    playStep();
    loopTimerRef.current = window.setInterval(playStep, 1000);
    return () => {
      if (loopTimerRef.current) {
        window.clearInterval(loopTimerRef.current);
        loopTimerRef.current = null;
      }
    };
  }, [isPlaying, current]);

  async function handleToggleOffline(trackId: string) {
    const res = await apiFetch<{ tracks: MusicTrack[] }>(`/api/music/${trackId}/toggle-save`, {
      method: 'POST',
    });
    setTracks(res.tracks);
  }

  const fmtTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 u-glass rounded-3xl p-6 space-y-5 h-fit">
        {current && (
          <>
            <div className="relative rounded-2xl overflow-hidden aspect-square max-h-64 w-full border border-white/10">
              <img
                src={current.coverImage || '/assets/brand/skyline-banner.png'}
                alt={current.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <div className="text-xs text-rose-300 font-medium">{current.genre}</div>
                <h2 className="text-xl font-bold text-white truncate">{current.title}</h2>
                <p className="text-xs text-zinc-300 truncate">{current.artist}</p>
              </div>
            </div>

            <div>
              <input
                type="range"
                aria-label="Track progress"
                min={0}
                max={current.durationSec}
                value={elapsedSec}
                onChange={(e) => setElapsedSec(Number(e.target.value))}
                className="w-full accent-rose-500"
              />
              <div className="flex justify-between text-xs font-mono text-zinc-400 mt-1 tabular-nums">
                <span>{fmtTime(elapsedSec)}</span>
                <span>{fmtTime(current.durationSec)}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                aria-label="Previous track"
                onClick={() => {
                  const idx = tracks.findIndex((t) => t.id === current.id);
                  const prev = tracks[(idx - 1 + tracks.length) % tracks.length];
                  if (prev) {
                    setActiveId(prev.id);
                    setElapsedSec(0);
                  }
                }}
                className="min-h-[44px] min-w-[44px] rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center"
              >
                <SkipBack className="w-5 h-5" />
              </button>

              <button
                type="button"
                aria-label={isPlaying ? 'Pause music' : 'Play music'}
                onClick={() => setIsPlaying((p) => !p)}
                className="w-14 h-14 rounded-full bg-gradient-to-r from-rose-600 to-red-600 hover:opacity-90 text-white flex items-center justify-center shadow-lg"
              >
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
              </button>

              <button
                type="button"
                aria-label="Next track"
                onClick={() => {
                  const idx = tracks.findIndex((t) => t.id === current.id);
                  const next = tracks[(idx + 1) % tracks.length];
                  if (next) {
                    setActiveId(next.id);
                    setElapsedSec(0);
                  }
                }}
                className="min-h-[44px] min-w-[44px] rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>
          </>
        )}
      </div>

      <div className="lg:col-span-7 u-glass rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-rose-400" />
              <span>Studio Catalog & Playlists</span>
            </h3>
            <p className="text-xs text-zinc-400">Synthesized studio stems with offline library caching</p>
          </div>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tracks or artists..."
            className="min-h-[40px] px-3.5 rounded-xl bg-black/40 border border-white/15 text-sm"
          />
        </div>

        <div className="space-y-2.5">
          {filtered.map((t) => {
            const active = current?.id === t.id;
            return (
              <div
                key={t.id}
                className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                  active ? 'bg-rose-600/15 border-rose-500/40' : 'bg-black/30 border-white/10'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(t.id);
                    setElapsedSec(0);
                    setIsPlaying(true);
                  }}
                  className="flex items-center gap-3 min-w-0 text-left flex-1"
                >
                  <img
                    src={t.coverImage || '/assets/brand/skyline-banner.png'}
                    alt={t.title}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{t.title}</div>
                    <div className="text-xs text-zinc-400 truncate">
                      {t.artist} · {t.album} · {fmtTime(t.durationSec)}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  aria-label={t.savedOffline ? `Remove ${t.title} from offline` : `Save ${t.title} offline`}
                  onClick={() => handleToggleOffline(t.id)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border ${
                    t.savedOffline
                      ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{t.savedOffline ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
