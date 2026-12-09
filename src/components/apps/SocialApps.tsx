import React, { useEffect, useState } from 'react';
import {
  Heart,
  MessageCircle,
  Mic,
  PhoneCall,
  PhoneOff,
  Plus,
  Send,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiFetch } from '../../utils/api';
import type { CallLogItem, ContactItem, MessageThread, SocialPost } from '../../types/unidentified';

/* ================= INSTAGRAM ================= */
export function InstagramApp() {
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [activeStory, setActiveStory] = useState<string | null>(null);
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});

  useEffect(() => {
    apiFetch<{ posts: SocialPost[] }>('/api/social/posts')
      .then((res) => setPosts(res.posts.filter((p) => p.platform === 'instagram')))
      .catch(() => {});
  }, []);

  const stories = [
    { name: 'Michelle', img: '/assets/brand/michelle-avatar.png' },
    { name: 'Amara', img: '/assets/brand/tiktok-creator.png' },
    { name: 'Apex', img: '/assets/brand/supercar-showcase.png' },
    { name: 'Skyline', img: '/assets/brand/insta-sunset.png' },
  ];

  async function handleLike(id: string) {
    const res = await apiFetch<{ post: SocialPost }>(`/api/social/posts/${id}/like`, {
      method: 'POST',
    });
    setPosts((prev) => prev.map((p) => (p.id === res.post.id ? res.post : p)));
  }

  async function handleComment(id: string, e: React.FormEvent) {
    e.preventDefault();
    const text = (commentMap[id] || '').trim();
    if (!text) return;
    const res = await apiFetch<{ post: SocialPost }>(`/api/social/posts/${id}/comment`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    setPosts((prev) => prev.map((p) => (p.id === res.post.id ? res.post : p)));
    setCommentMap((m) => ({ ...m, [id]: '' }));
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Stories Bar */}
      <div className="u-glass rounded-2xl p-4 flex items-center gap-4 overflow-x-auto">
        {stories.map((st) => (
          <button
            key={st.name}
            type="button"
            onClick={() => setActiveStory(st.name)}
            className="flex flex-col items-center gap-1.5 shrink-0"
          >
            <div className="p-0.5 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-fuchsia-600">
              <img
                src={st.img}
                alt={st.name}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border-2 border-[#08080c]"
              />
            </div>
            <span className="text-xs font-medium">{st.name}</span>
          </button>
        ))}
      </div>

      {activeStory && (
        <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/40 flex items-center justify-between text-sm">
          <span>Viewing {activeStory}&rsquo;s Story · Live UNIDENTIFIED moment</span>
          <button type="button" onClick={() => setActiveStory(null)} className="text-xs underline">
            Close
          </button>
        </div>
      )}

      <div className="space-y-6">
        {posts.map((post) => (
          <article key={post.id} className="u-glass rounded-3xl overflow-hidden">
            <div className="px-5 py-3.5 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold">{post.author}</div>
                <div className="text-xs text-zinc-400">
                  {post.location} · {post.createdAt}
                </div>
              </div>
              <span className="text-xs text-zinc-400">{post.handle}</span>
            </div>

            {post.image && (
              <img
                src={post.image}
                alt={post.caption}
                referrerPolicy="no-referrer"
                className="w-full max-h-[380px] object-cover"
              />
            )}

            <div className="p-5 space-y-3">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => handleLike(post.id)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium"
                >
                  <Heart
                    className={`w-5 h-5 ${post.likedByMe ? 'fill-red-500 text-red-500' : ''}`}
                  />
                  <span className="tabular-nums">{post.likes.toLocaleString()}</span>
                </button>
                <span className="inline-flex items-center gap-1.5 text-sm text-zinc-400">
                  <MessageCircle className="w-5 h-5" />
                  <span className="tabular-nums">{post.comments.length}</span>
                </span>
              </div>

              <p className="text-sm">
                <span className="font-semibold mr-2">{post.handle}</span>
                {post.caption}
              </p>

              <div className="space-y-1.5">
                {post.comments.map((c) => (
                  <div key={c.id} className="text-xs text-zinc-300">
                    <span className="font-semibold mr-1.5">{c.author}</span>
                    {c.text}
                  </div>
                ))}
              </div>

              <form onSubmit={(e) => handleComment(post.id, e)} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={commentMap[post.id] || ''}
                  onChange={(e) => setCommentMap((m) => ({ ...m, [post.id]: e.target.value }))}
                  placeholder="Add a comment..."
                  className="flex-1 min-h-[40px] px-3 rounded-xl bg-black/40 border border-white/15 text-xs"
                />
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                >
                  Post
                </button>
              </form>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ================= FACEBOOK ================= */
export function FacebookApp() {
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [draft, setDraft] = useState('');
  const [tab, setTab] = useState<'feed' | 'groups' | 'marketplace'>('feed');

  useEffect(() => {
    apiFetch<{ posts: SocialPost[] }>('/api/social/posts')
      .then((res) => setPosts(res.posts.filter((p) => p.platform === 'facebook')))
      .catch(() => {});
  }, []);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    const res = await apiFetch<{ post: SocialPost }>('/api/social/posts', {
      method: 'POST',
      body: JSON.stringify({ platform: 'facebook', caption: draft }),
    });
    setPosts((prev) => [res.post, ...prev]);
    setDraft('');
  }

  async function handleLike(id: string) {
    const res = await apiFetch<{ post: SocialPost }>(`/api/social/posts/${id}/like`, {
      method: 'POST',
    });
    setPosts((prev) => prev.map((p) => (p.id === res.post.id ? res.post : p)));
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-2">
        {(
          [
            ['feed', 'Community Feed'],
            ['groups', 'Groups'],
            ['marketplace', 'Marketplace'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold ${
              tab === k
                ? 'bg-blue-600 text-white'
                : 'bg-zinc-200 dark:bg-white/5 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'feed' && (
        <div className="space-y-5">
          <form onSubmit={handlePublish} className="u-glass rounded-2xl p-4 space-y-3">
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Share an update with your UNIDENTIFIED community..."
              className="w-full rounded-xl bg-black/40 border border-white/15 p-3 text-sm"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[40px] px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
              >
                Publish Post
              </button>
            </div>
          </form>

          {posts.map((p) => (
            <article key={p.id} className="u-glass rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm">{p.author}</div>
                  <div className="text-xs text-zinc-400">
                    {p.handle} · {p.createdAt}
                  </div>
                </div>
              </div>
              <p className="text-sm text-zinc-200">{p.caption}</p>
              {p.image && (
                <img
                  src={p.image}
                  alt={p.caption}
                  referrerPolicy="no-referrer"
                  className="w-full h-52 object-cover rounded-2xl"
                />
              )}
              <div className="pt-2 border-t border-white/10 flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => handleLike(p.id)}
                  className="text-xs font-medium inline-flex items-center gap-1.5 text-zinc-300 hover:text-blue-400"
                >
                  <Heart className={`w-4 h-4 ${p.likedByMe ? 'fill-blue-500 text-blue-500' : ''}`} />
                  <span className="tabular-nums">{p.likes} Likes</span>
                </button>
                <span className="text-xs text-zinc-400 tabular-nums">
                  {p.comments.length} Comments
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'groups' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: 'UNIDENTIFIED Creators Guild', members: '18.4K members' },
            { name: 'Lagos Founders & Tech Network', members: '12.1K members' },
            { name: 'Apex Motorsport Club', members: '6.8K members' },
            { name: 'Digital Cinema & UIGPT Directors', members: '9.2K members' },
          ].map((g) => (
            <div key={g.name} className="u-glass rounded-2xl p-5 flex items-center justify-between">
              <div>
                <div className="font-semibold text-sm">{g.name}</div>
                <div className="text-xs text-zinc-400 mt-0.5">{g.members}</div>
              </div>
              <Users className="w-5 h-5 text-blue-400" />
            </div>
          ))}
        </div>
      )}

      {tab === 'marketplace' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { title: 'Studio Reference Monitor Pair', price: '₦240,000', loc: 'Victoria Island' },
            { title: 'Carbon Acoustic Guitar', price: '₦165,000', loc: 'Lekki Phase 1' },
          ].map((item) => (
            <div key={item.title} className="u-glass rounded-2xl p-5">
              <div className="font-semibold text-sm">{item.title}</div>
              <div className="text-base font-bold text-blue-400 font-mono mt-1">{item.price}</div>
              <div className="text-xs text-zinc-400 mt-1">{item.loc} · Peer listing</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================= MESSAGES ================= */
export function MessagesApp() {
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [text, setText] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [showNewThread, setShowNewThread] = useState(false);

  useEffect(() => {
    apiFetch<{ threads: MessageThread[] }>('/api/messages')
      .then((res) => {
        setThreads(res.threads);
        if (res.threads[0]) setActiveId(res.threads[0].id);
      })
      .catch(() => {});
  }, []);

  const active = threads.find((t) => t.id === activeId) || threads[0] || null;

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!active || !text.trim()) return;
    const res = await apiFetch<{ thread: MessageThread; threads: MessageThread[] }>(
      `/api/messages/${active.id}`,
      {
        method: 'POST',
        body: JSON.stringify({ text, type: 'text' }),
      }
    );
    setThreads(res.threads);
    setText('');
  }

  async function sendVoiceNote() {
    if (!active) return;
    const res = await apiFetch<{ threads: MessageThread[] }>(`/api/messages/${active.id}`, {
      method: 'POST',
      body: JSON.stringify({ text: 'Voice note (0:08)', type: 'voice', durationSec: 8 }),
    });
    setThreads(res.threads);
  }

  async function createThread(e: React.FormEvent) {
    e.preventDefault();
    if (!newContactName.trim()) return;
    const res = await apiFetch<{ thread: MessageThread; threads: MessageThread[] }>(
      '/api/messages/thread',
      {
        method: 'POST',
        body: JSON.stringify({ title: newContactName }),
      }
    );
    setThreads(res.threads);
    setActiveId(res.thread.id);
    setNewContactName('');
    setShowNewThread(false);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[560px]">
      <div className="lg:col-span-4 u-glass rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-base font-bold">Conversations</h2>
          <button
            type="button"
            aria-label="New message thread"
            onClick={() => setShowNewThread((s) => !s)}
            className="min-h-[36px] min-w-[36px] rounded-xl bg-emerald-600/20 text-emerald-300 flex items-center justify-center"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {showNewThread && (
          <form onSubmit={createThread} className="flex gap-2">
            <input
              type="text"
              value={newContactName}
              onChange={(e) => setNewContactName(e.target.value)}
              placeholder="Recipient name..."
              className="flex-1 min-h-[38px] px-3 rounded-xl bg-black/40 border border-white/15 text-xs"
            />
            <button type="submit" className="px-3 rounded-xl bg-emerald-600 text-white text-xs">
              Start
            </button>
          </form>
        )}

        <div className="space-y-1.5">
          {threads.map((t) => {
            const last = t.messages[t.messages.length - 1];
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveId(t.id)}
                className={`w-full p-3 rounded-2xl text-left transition-colors ${
                  active?.id === t.id ? 'bg-emerald-600/15 border border-emerald-500/40' : 'hover:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{t.title}</span>
                  <span className="text-[11px] text-zinc-500">{t.handle}</span>
                </div>
                <p className="text-xs text-zinc-400 truncate mt-1">
                  {last ? last.text : 'No messages yet'}
                </p>
              </button>
            );
          })}
        </div>

        <div className="p-3 rounded-xl bg-black/30 border border-white/10 text-[11px] text-zinc-400">
          Platform messaging runs live inside UNIDENTIFIED. External SMS delivery requires a licensed telecom gateway.
        </div>
      </div>

      <div className="lg:col-span-8 u-glass rounded-3xl flex flex-col overflow-hidden">
        {active ? (
          <>
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <div className="font-bold text-sm">{active.title}</div>
                <div className="text-xs text-zinc-400">
                  {active.handle} {active.isGroup ? '· Group Channel' : '· Encrypted Platform Chat'}
                </div>
              </div>
            </div>

            <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[420px]">
              {active.messages.map((m) => {
                const mine = m.senderName === 'You' || m.senderId.startsWith('user-');
                return (
                  <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm ${
                        mine ? 'bg-emerald-600 text-white' : 'bg-zinc-900 border border-white/10 text-zinc-100'
                      }`}
                    >
                      <div>{m.text}</div>
                      <div className="text-[10px] opacity-70 mt-1 text-right">{m.status}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={sendMessage} className="p-4 border-t border-white/10 flex items-center gap-2">
              <button
                type="button"
                aria-label="Send voice note"
                onClick={sendVoiceNote}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-300"
              >
                <Mic className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-black/40 border border-white/15 text-sm"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          </>
        ) : (
          <div className="p-6 text-sm text-zinc-400">Select a conversation to start messaging.</div>
        )}
      </div>
    </div>
  );
}

/* ================= PHONE ================= */
export function PhoneApp() {
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [callLogs, setCallLogs] = useState<CallLogItem[]>([]);
  const [dialed, setDialed] = useState('');
  const [activeCallName, setActiveCallName] = useState<string | null>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');

  useEffect(() => {
    apiFetch<{ contacts: ContactItem[]; callLogs: CallLogItem[] }>('/api/phone')
      .then((res) => {
        setContacts(res.contacts);
        setCallLogs(res.callLogs);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!activeCallName) return;
    const t = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [activeCallName]);

  async function startCall(phone: string, contactName?: string) {
    if (!phone.trim()) return;
    setActiveCallName(contactName || phone);
    setCallSeconds(0);
    const res = await apiFetch<{ callLogs: CallLogItem[] }>('/api/phone/call', {
      method: 'POST',
      body: JSON.stringify({ phone, contactName, durationSec: 15 }),
    });
    setCallLogs(res.callLogs);
  }

  async function addContact(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    const res = await apiFetch<{ contacts: ContactItem[] }>('/api/phone/contacts', {
      method: 'POST',
      body: JSON.stringify({ name: newName, phone: newPhone }),
    });
    setContacts(res.contacts);
    setNewName('');
    setNewPhone('');
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Dial Pad */}
      <div className="lg:col-span-5 u-glass rounded-3xl p-6 space-y-5">
        {activeCallName ? (
          <div className="p-6 rounded-2xl bg-black/50 border border-emerald-500/40 text-center space-y-4">
            <div className="text-xs text-emerald-400">Active Platform Call</div>
            <div className="text-xl font-bold">{activeCallName}</div>
            <div className="font-mono text-2xl tabular-nums">
              {Math.floor(callSeconds / 60)}:{String(callSeconds % 60).padStart(2, '0')}
            </div>
            <button
              type="button"
              onClick={() => setActiveCallName(null)}
              className="w-14 h-14 mx-auto rounded-full bg-red-600 hover:bg-red-500 text-white flex items-center justify-center"
              aria-label="End call"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
          </div>
        ) : (
          <>
            <input
              type="tel"
              value={dialed}
              onChange={(e) => setDialed(e.target.value)}
              placeholder="Enter number or handle"
              className="w-full min-h-[52px] px-4 rounded-2xl bg-black/40 border border-white/15 text-center font-mono text-xl tracking-wider"
            />

            <div className="grid grid-cols-3 gap-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => setDialed((d) => d + digit)}
                  className="min-h-[54px] rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 font-mono text-xl font-semibold"
                >
                  {digit}
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => startCall(dialed)}
                disabled={!dialed.trim()}
                className="flex-1 min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold inline-flex items-center justify-center gap-2"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Call</span>
              </button>
              <button
                type="button"
                onClick={() => setDialed((d) => d.slice(0, -1))}
                className="min-h-[48px] px-4 rounded-2xl bg-white/5 border border-white/10 text-xs"
              >
                Delete
              </button>
            </div>
          </>
        )}
        <p className="text-[11px] text-zinc-400">
          Platform VoIP calls log immediately. External PSTN dialing & carrier airtime require an authorized telecom provider.
        </p>
      </div>

      {/* Contacts & History */}
      <div className="lg:col-span-7 space-y-6">
        <form onSubmit={addContact} className="u-glass rounded-3xl p-5 space-y-3">
          <div className="text-sm font-bold flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-emerald-400" />
            <span>Add Contact</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full name"
              className="min-h-[42px] px-3 rounded-xl bg-black/40 border border-white/15 text-sm"
            />
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+234 800..."
              className="min-h-[42px] px-3 rounded-xl bg-black/40 border border-white/15 text-sm"
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              Save Contact
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="u-glass rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-bold">Contacts</h3>
            {contacts.map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-xl bg-black/30 border border-white/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{c.name}</div>
                  <div className="text-xs text-zinc-400 font-mono">{c.phone}</div>
                </div>
                <button
                  type="button"
                  aria-label={`Call ${c.name}`}
                  onClick={() => startCall(c.phone, c.name)}
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center"
                >
                  <PhoneCall className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="u-glass rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-bold">Recent Calls</h3>
            {callLogs.map((log) => (
              <div key={log.id} className="p-3 rounded-xl bg-black/30 border border-white/10 text-xs">
                <div className="font-semibold">{log.contactName}</div>
                <div className="text-zinc-400 mt-0.5 font-mono">
                  {log.direction} · {log.phone} · {log.durationSec}s
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">
                  {log.channel === 'unidentified_voip'
                    ? 'UNIDENTIFIED VoIP'
                    : 'Carrier PSTN integration required for live line'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
