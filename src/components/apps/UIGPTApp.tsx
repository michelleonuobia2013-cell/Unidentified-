import React, { useState } from 'react';
import { BookOpen, Film, MessageSquare, PenTool, Send } from 'lucide-react';
import { apiFetch } from '../../utils/api';

type UIGPTMode = 'assistant' | 'writer' | 'research' | 'cinema';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode: UIGPTMode;
}

const MODE_LIST: {
  id: UIGPTMode;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  starter: string;
}[] = [
  {
    id: 'assistant',
    label: 'Assistant',
    hint: 'General conversation & problem solving',
    icon: MessageSquare,
    starter: 'Help me organize my week across business, music, and travel.',
  },
  {
    id: 'writer',
    label: 'Writing Studio',
    hint: 'Articles, scripts & editorial drafts',
    icon: PenTool,
    starter: 'Draft a crisp product launch announcement for a flagship obsidian audio device.',
  },
  {
    id: 'research',
    label: 'Research Brief',
    hint: 'Structured analysis & comparisons',
    icon: BookOpen,
    starter: 'Compare African fintech payment rails for cross-border merchant payouts.',
  },
  {
    id: 'cinema',
    label: 'Movie & Video Director',
    hint: 'Shot lists, scenes & production cues',
    icon: Film,
    starter: 'Write a 4-scene cinematic trailer storyboard set on a rainy Lagos skyline.',
  },
];

export function UIGPTApp({ userName }: { userName: string }) {
  const [mode, setMode] = useState<UIGPTMode>('assistant');
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'intro',
      role: 'assistant',
      mode: 'assistant',
      text: `Hello ${userName}. UIGPT is ready for conversation, writing, research briefs, and movie storyboarding.`,
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendPrompt(textToSend: string) {
    const clean = textToSend.trim();
    if (!clean || loading) return;
    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      mode,
    };
    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setLoading(true);
    try {
      const res = await apiFetch<{ text: string; mode: UIGPTMode }>('/api/uigpt/generate', {
        method: 'POST',
        body: JSON.stringify({ prompt: clean, mode }),
      });
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: res.text, mode: res.mode },
      ]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'UIGPT request failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[600px]">
      {/* Dedicated Left Studio Modes */}
      <aside className="lg:col-span-4 u-glass rounded-3xl p-5 space-y-4 h-fit">
        <div>
          <h2 className="text-xl font-bold u-silver-text">UIGPT Studio</h2>
          <p className="text-xs text-zinc-400 mt-1">
            Dedicated conversational intelligence and production workspace.
          </p>
        </div>

        <div className="space-y-2">
          {MODE_LIST.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`w-full p-3.5 rounded-2xl text-left border transition-all flex items-start gap-3 ${
                  active
                    ? 'bg-red-600/15 border-red-500/50 text-white'
                    : 'bg-black/30 border-white/10 text-zinc-300 hover:bg-white/5'
                }`}
              >
                <Icon className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-semibold">{m.label}</div>
                  <div className="text-xs text-zinc-400 mt-0.5">{m.hint}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 text-xs text-zinc-400">
          Text, writing, research, and production scripts run via server-side Gemini. Pixel video/image rendering requires a paid billing key.
        </div>
      </aside>

      {/* Main Conversation Stream */}
      <section className="lg:col-span-8 u-glass rounded-3xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold">
              {MODE_LIST.find((m) => m.id === mode)?.label}
            </div>
            <div className="text-xs text-zinc-400">
              {MODE_LIST.find((m) => m.id === mode)?.hint}
            </div>
          </div>
          <button
            type="button"
            onClick={() => sendPrompt(MODE_LIST.find((m) => m.id === mode)?.starter || '')}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-medium"
          >
            Run Sample Prompt
          </button>
        </div>

        <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[480px]">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-red-600 text-white'
                    : 'bg-zinc-900 border border-white/10 text-zinc-100'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-xs text-zinc-400">UIGPT is generating your response...</div>
          )}
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-xs">
              {error}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(prompt);
          }}
          className="p-4 border-t border-white/10 flex items-center gap-3 bg-black/30"
        >
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask UIGPT anything..."
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500"
          />
          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            aria-label="Send prompt"
            className="min-h-[46px] px-5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-semibold inline-flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </section>
    </div>
  );
}
