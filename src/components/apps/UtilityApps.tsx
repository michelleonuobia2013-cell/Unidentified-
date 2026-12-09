import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar as CalendarIcon,
  CloudSun,
  Globe,
  MapPin,
  Navigation,
  Newspaper,
  Package,
  Plane,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../../utils/api';
import type { AppId, CalendarEvent, NoteItem } from '../../types/unidentified';

/* ================= MAPS ================= */
export function MapsApp() {
  const [destination, setDestination] = useState('Victoria Island, Lagos');
  const [routeInfo, setRouteInfo] = useState({ eta: '18 mins', distance: '8.4 km', mode: 'Fastest Route' });

  const places = [
    { name: 'Victoria Island, Lagos', eta: '18 mins', distance: '8.4 km' },
    { name: 'Lekki Admiralty Bridge', eta: '24 mins', distance: '12.1 km' },
    { name: 'Murtala Muhammed International', eta: '42 mins', distance: '26.5 km' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 u-glass rounded-3xl p-5 space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <MapPin className="w-5 h-5 text-sky-400" />
          <span>UNIDENTIFIED Maps</span>
        </h2>
        <input
          type="text"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          placeholder="Search destination..."
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/15 text-sm"
        />
        <div className="space-y-2">
          {places.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => {
                setDestination(p.name);
                setRouteInfo({ eta: p.eta, distance: p.distance, mode: 'Optimal Transit' });
              }}
              className="w-full p-3 rounded-xl bg-black/30 border border-white/10 text-left hover:border-sky-500/50"
            >
              <div className="text-sm font-semibold">{p.name}</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                {p.eta} · {p.distance}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-8 u-glass rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs text-sky-400 font-medium">{routeInfo.mode}</div>
            <h3 className="text-lg font-bold">{destination}</h3>
          </div>
          <div className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
            {routeInfo.eta} ({routeInfo.distance})
          </div>
        </div>

        {/* Interactive Vector District Grid */}
        <svg viewBox="0 0 640 300" className="w-full h-64 rounded-2xl bg-[#070b14] border border-white/10">
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="640" height="300" fill="url(#grid)" />
          <path d="M 80 230 Q 220 190 340 140 T 540 85" fill="none" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <circle cx="80" cy="230" r="8" fill="#e4e4e7" />
          <circle cx="540" cy="85" r="10" fill="#dc2626" />
        </svg>

        <div className="text-xs text-zinc-400 flex items-center gap-2">
          <Navigation className="w-4 h-4 text-sky-400" />
          <span>Interactive vector navigation preview. Live turn-by-turn GPS traffic requires Google Maps Platform key.</span>
        </div>
      </div>
    </div>
  );
}

/* ================= WEATHER ================= */
export function WeatherApp() {
  const [city, setCity] = useState('Lagos');
  const data: Record<string, { temp: number; cond: string; humidity: string; wind: string }> = {
    Lagos: { temp: 28, cond: 'Partly Cloudy', humidity: '74%', wind: '14 km/h' },
    London: { temp: 11, cond: 'Clear Skies', humidity: '62%', wind: '19 km/h' },
    Dubai: { temp: 26, cond: 'Sunny', humidity: '41%', wind: '11 km/h' },
    NewYork: { temp: 6, cond: 'Crisp & Windy', humidity: '52%', wind: '22 km/h' },
  };
  const info = data[city] || data.Lagos;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex gap-2 overflow-x-auto">
        {Object.keys(data).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCity(c)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold ${
              city === c ? 'bg-blue-600 text-white' : 'bg-white/5 text-zinc-300'
            }`}
          >
            {c === 'NewYork' ? 'New York' : c}
          </button>
        ))}
      </div>

      <div className="rounded-3xl p-8 bg-gradient-to-br from-blue-950 via-indigo-950 to-zinc-950 border border-blue-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <div className="text-xs text-blue-300 font-medium">Current Conditions</div>
          <h2 className="text-3xl font-bold text-white mt-1">{city === 'NewYork' ? 'New York' : city}</h2>
          <p className="text-sm text-zinc-300 mt-1">{info.cond}</p>
        </div>
        <div className="flex items-center gap-4">
          <CloudSun className="w-14 h-14 text-amber-400" />
          <div className="text-5xl font-bold font-mono tabular-nums text-white">{info.temp}°C</div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          ['Humidity', info.humidity],
          ['Wind Speed', info.wind],
          ['Thu', '29°C · Bright'],
          ['Fri', '27°C · Breezy'],
        ].map(([k, v]) => (
          <div key={k} className="u-glass rounded-2xl p-4">
            <div className="text-xs text-zinc-400">{k}</div>
            <div className="text-base font-bold mt-1 font-mono tabular-nums">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= CALENDAR & NOTES ================= */
export function CalendarApp() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-12-20');
  const [time, setTime] = useState('14:00');

  useEffect(() => {
    apiFetch<{ events: CalendarEvent[] }>('/api/productivity')
      .then((res) => setEvents(res.events))
      .catch(() => {});
  }, []);

  async function addEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await apiFetch<{ events: CalendarEvent[] }>('/api/productivity/events', {
      method: 'POST',
      body: JSON.stringify({ title, date, time, category: 'Personal' }),
    });
    setEvents(res.events);
    setTitle('');
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={addEvent} className="lg:col-span-5 u-glass rounded-3xl p-6 space-y-4 h-fit">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-red-500" />
          <span>Add Schedule Event</span>
        </h2>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Event title"
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/15 text-sm"
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-[44px] px-3 rounded-xl bg-black/40 border border-white/15 text-sm"
          />
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="min-h-[44px] px-3 rounded-xl bg-black/40 border border-white/15 text-sm"
          />
        </div>
        <button type="submit" className="w-full min-h-[46px] rounded-xl bg-red-600 text-white font-semibold text-sm">
          Add Event
        </button>
      </form>

      <div className="lg:col-span-7 u-glass rounded-3xl p-6 space-y-3">
        <h3 className="text-base font-bold">Upcoming Events</h3>
        {events.map((ev) => (
          <div key={ev.id} className="p-4 rounded-2xl bg-black/30 border border-white/10 flex items-center justify-between">
            <div>
              <div className="font-semibold text-sm">{ev.title}</div>
              <div className="text-xs text-zinc-400 mt-0.5">{ev.category}</div>
            </div>
            <div className="text-right font-mono text-xs text-zinc-300 tabular-nums">
              <div>{ev.date}</div>
              <div className="text-zinc-500">{ev.time}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotesApp() {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    apiFetch<{ notes: NoteItem[] }>('/api/productivity')
      .then((res) => setNotes(res.notes))
      .catch(() => {});
  }, []);

  async function saveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await apiFetch<{ notes: NoteItem[] }>('/api/productivity/notes', {
      method: 'POST',
      body: JSON.stringify({ title, content, folder: 'Personal' }),
    });
    setNotes(res.notes);
    setTitle('');
    setContent('');
  }

  async function deleteNote(id: string) {
    const res = await apiFetch<{ notes: NoteItem[] }>(`/api/productivity/notes/${id}`, {
      method: 'DELETE',
    });
    setNotes(res.notes);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={saveNote} className="lg:col-span-5 u-glass rounded-3xl p-6 space-y-4 h-fit">
        <h2 className="text-lg font-bold">Notes & Cloud Vault</h2>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Note title"
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/15 text-sm"
        />
        <textarea
          rows={5}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write encrypted note or document draft..."
          className="w-full rounded-xl bg-black/40 border border-white/15 p-3.5 text-sm"
        />
        <button type="submit" className="w-full min-h-[46px] rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm">
          Save & Sync Note
        </button>
      </form>

      <div className="lg:col-span-7 space-y-3">
        {notes.map((n) => (
          <div key={n.id} className="u-glass rounded-2xl p-5 flex items-start justify-between gap-4">
            <div>
              <div className="font-bold text-sm">{n.title}</div>
              <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed">{n.content}</p>
              <div className="text-[11px] text-zinc-500 mt-2">
                {n.folder} · Synced
              </div>
            </div>
            <button
              type="button"
              aria-label={`Delete ${n.title}`}
              onClick={() => deleteNote(n.id)}
              className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-red-600/20 flex items-center justify-center text-zinc-400 hover:text-red-400"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= NEWS & INSTALLABLE MODULES ================= */
export function NewsApp() {
  const articles = [
    {
      id: 'n1',
      topic: 'Technology',
      title: 'Cross-Platform Digital Ecosystems Consolidate Identity & Media',
      summary: 'Super-app architectures are uniting messaging, commerce, and entertainment under single cryptographic sessions.',
      time: '2h ago',
    },
    {
      id: 'n2',
      topic: 'Markets',
      title: 'Digital Asset Volatility & Paper Trading Education Surge in 2026',
      summary: 'Retail analysts increasingly test strategies in risk-free simulation desks before entering regulated markets.',
      time: '4h ago',
    },
    {
      id: 'n3',
      topic: 'Culture',
      title: 'Lagos Independent Audio Producers Lead West African Streaming Growth',
      summary: 'Boutique studio collectives are releasing high-resolution stems directly to connected streaming hubs.',
      time: '6h ago',
    },
  ];
  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <h2 className="text-xl font-bold flex items-center gap-2">
        <Newspaper className="w-5 h-5 text-zinc-300" />
        <span>UNIDENTIFIED News Briefing</span>
      </h2>
      {articles.map((a) => (
        <article key={a.id} className="u-glass rounded-2xl p-6 space-y-2">
          <div className="text-xs text-red-400 font-medium">
            {a.topic} · {a.time}
          </div>
          <h3 className="text-lg font-bold">{a.title}</h3>
          <p className="text-sm text-zinc-300">{a.summary}</p>
        </article>
      ))}
    </div>
  );
}

export function ModuleWorldApp({ appId }: { appId: AppId }) {
  const meta: Record<string, { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }>; items: string[] }> = {
    market: {
      title: 'UNIDENTIFIED Market',
      subtitle: 'Curated electronics, creator gear & apparel drops',
      icon: ShoppingBag,
      items: ['Obsidian Studio Headphones — ₦185,000', 'UNIDENTIFIED Signature Hoodie — ₦48,500', 'Creator Tripod Pro — ₦64,000'],
    },
    learn: {
      title: 'UNIDENTIFIED Learn',
      subtitle: 'Structured classrooms & technical certifications',
      icon: BookOpen,
      items: ['Module 01: Full-Stack Systems Architecture', 'Module 02: Financial Risk & Paper Trading', 'Module 03: Cinematic Lighting & Sound'],
    },
    travel: {
      title: 'UNIDENTIFIED Travel',
      subtitle: 'Flights, stays & cross-city itinerary management',
      icon: Plane,
      items: ['Lagos (LOS) → London Heathrow (LHR) · 6h 35m', 'Lagos (LOS) → Dubai (DXB) · 7h 15m', 'Victoria Island Boutique Suites'],
    },
    delivery: {
      title: 'UNIDENTIFIED Delivery',
      subtitle: 'Express meal, grocery & courier dispatch',
      icon: Package,
      items: ['Victoria Island Express Hub — 25 min ETA', 'Lekki Artisan Groceries — Same-Day Slot', 'Direct Document Courier'],
    },
    world: {
      title: 'UNIDENTIFIED World',
      subtitle: 'Digital lounges, virtual galleries & creator spaces',
      icon: Globe,
      items: ['Obsidian Skybridge Lounge (Active)', 'Apex Motorsport Showroom', 'Creators Audio Listening Room'],
    },
  };
  const cfg = meta[appId] || meta.world;
  const Icon = cfg.icon;
  const [selected, setSelected] = useState(cfg.items[0]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="u-glass rounded-3xl p-6 flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-red-600/20 border border-red-500/40 flex items-center justify-center">
          <Icon className="w-7 h-7 text-red-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold">{cfg.title}</h2>
          <p className="text-xs text-zinc-400 mt-0.5">{cfg.subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cfg.items.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setSelected(item)}
            className={`p-5 rounded-2xl border text-left transition-colors ${
              selected === item ? 'bg-red-600/15 border-red-500/50' : 'u-glass hover:border-white/25'
            }`}
          >
            <div className="text-sm font-semibold">{item}</div>
            <div className="text-xs text-zinc-400 mt-2">Tap to inspect</div>
          </button>
        ))}
      </div>

      <div className="u-glass rounded-2xl p-5 text-sm text-zinc-300">
        Active selection: <span className="font-semibold text-white">{selected}</span>
      </div>
    </div>
  );
}

/* ================= CAMERA & GALLERY ================= */
export function CameraGalleryApp() {
  const photos = [
    { id: 'p1', title: 'UNIDENTIFIED Night Skyline', src: '/assets/brand/skyline-banner.png', tag: 'Cityscape' },
    { id: 'p2', title: 'Obsidian Supercar Studio', src: '/assets/brand/supercar-showcase.png', tag: 'Automotive' },
    { id: 'p3', title: 'Golden Horizon Palms', src: '/assets/brand/insta-sunset.png', tag: 'Editorial' },
    { id: 'p4', title: 'Apex Racing Realm', src: '/assets/brand/game-car.png', tag: 'Motorsport' },
  ];
  const [selected, setSelected] = useState(photos[0]);

  return (
    <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 u-glass rounded-3xl overflow-hidden">
        <div className="relative h-72 sm:h-96 bg-black">
          <img
            src={selected.src}
            alt={selected.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/90 to-transparent flex items-end justify-between">
            <div>
              <div className="text-xs text-red-400 font-medium">{selected.tag}</div>
              <h2 className="text-lg font-bold text-white">{selected.title}</h2>
            </div>
            <span className="text-xs font-mono text-zinc-300">ISO 400 · f/1.8</span>
          </div>
        </div>
      </div>

      <div className="lg:col-span-4 u-glass rounded-3xl p-5 space-y-3">
        <h3 className="text-sm font-semibold">Synced Media Roll</h3>
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5">
          {photos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setSelected(photo)}
              className={`p-2 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                selected.id === photo.id ? 'bg-red-600/15 border-red-500/50' : 'bg-black/30 border-white/10 hover:border-white/25'
              }`}
            >
              <img
                src={photo.src}
                alt={photo.title}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-lg object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">{photo.title}</div>
                <div className="text-[11px] text-zinc-400">{photo.tag}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

