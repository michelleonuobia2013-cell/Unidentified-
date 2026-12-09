import React, { useEffect, useRef, useState } from 'react';
import { Award, Gamepad2, Trophy } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { scoreQuizAnswers } from '../../utils/ecosystemLogic';
import type { BankState, LeaderboardEntry } from '../../types/unidentified';

interface QuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    prompt: 'What should UNIDENTIFIED fundamentally become?',
    options: [
      'An all-in-one super app',
      'A digital world with apps',
      'A virtual society',
      'All of the above',
    ],
    correctIndex: 3,
  },
  {
    prompt: 'What are the official brand colours of UNIDENTIFIED?',
    options: [
      'Pastel pink & mint green',
      'Black, metallic silver & deep red',
      'Yellow & cyan neon',
      'Beige & olive',
    ],
    correctIndex: 1,
  },
  {
    prompt: 'How are virtual game rewards handled in UNIDENTIFIED Bank & Wallet?',
    options: [
      'Mixed with real bank deposits',
      'Separated in a dedicated Virtual Rewards Wallet',
      'Hidden from transaction logs',
      'Converted without authorization',
    ],
    correctIndex: 1,
  },
  {
    prompt: 'Where does UIGPT live inside the UNIDENTIFIED interface?',
    options: [
      'Floating over every app icon',
      'Inside its own dedicated UIGPT workspace',
      'Only inside Phone settings',
      'Removed from the ecosystem',
    ],
    correctIndex: 1,
  },
  {
    prompt: 'Which slogan represents UNIDENTIFIED?',
    options: [
      'One App. Infinite Possibilities.',
      'Code Faster Daily.',
      'Just Another Feed.',
      'Minimal Tools Only.',
    ],
    correctIndex: 0,
  },
];

export function GamesApp({
  onBankUpdated,
}: {
  onBankUpdated: (bank: BankState) => void;
}) {
  const [activeTab, setActiveTab] = useState<'hub' | 'reflex' | 'quiz'>('hub');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  // Quiz state
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<{
    correctCount: number;
    total: number;
    coinsEarned: number;
  } | null>(null);

  // Orbital Reflex Canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [reflexRunning, setReflexRunning] = useState(false);
  const [reflexScore, setReflexScore] = useState(0);
  const [reflexOver, setReflexOver] = useState(false);
  const laneRef = useRef(1); // 0, 1, 2
  const scoreRef = useRef(0);

  useEffect(() => {
    apiFetch<{ leaderboard: LeaderboardEntry[] }>('/api/games')
      .then((res) => setLeaderboard(res.leaderboard))
      .catch(() => {});
  }, []);

  async function recordGameScore(gameId: string, gameTitle: string, score: number, rewardCoins: number) {
    try {
      const res = await apiFetch<{ leaderboard: LeaderboardEntry[]; bank: BankState }>(
        '/api/games/score',
        {
          method: 'POST',
          body: JSON.stringify({ gameId, gameTitle, score, rewardCoins }),
        }
      );
      setLeaderboard(res.leaderboard);
      if (res.bank) onBankUpdated(res.bank);
    } catch {
      // ignore offline
    }
  }

  // Orbital Reflex Canvas Loop
  useEffect(() => {
    if (activeTab !== 'reflex' || !reflexRunning) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const lanes = [85, 190, 295];
    let obstacles: { lane: number; y: number; isOrb: boolean }[] = [];
    let frame = 0;
    let rafId = 0;
    let ended = false;
    scoreRef.current = 0;
    setReflexScore(0);
    setReflexOver(false);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        laneRef.current = Math.max(0, laneRef.current - 1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        laneRef.current = Math.min(2, laneRef.current + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const tick = () => {
      if (ended) return;
      frame++;
      // Survive first ~3 seconds cleanly before spawning hazards
      if (frame > 90 && frame % 34 === 0) {
        obstacles.push({
          lane: Math.floor(Math.random() * 3),
          y: -20,
          isOrb: Math.random() < 0.35,
        });
      }

      ctx.fillStyle = '#07070d';
      ctx.fillRect(0, 0, 380, 320);

      // Draw tracks with subtle scrolling motion ticks
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([12, 14]);
      ctx.lineDashOffset = -(frame * 3);
      for (const lx of lanes) {
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, 320);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      const playerX = lanes[laneRef.current];
      const playerY = 265;

      // Update obstacles
      const remaining: typeof obstacles = [];
      for (const ob of obstacles) {
        ob.y += 4.2 + Math.min(3.5, scoreRef.current / 300);
        const ox = lanes[ob.lane];

        if (ob.isOrb) {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(ox, ob.y, 10, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(ox - 16, ob.y - 12, 32, 24);
        }

        if (Math.abs(ob.y - playerY) < 22 && ob.lane === laneRef.current) {
          if (ob.isOrb) {
            scoreRef.current += 50;
            setReflexScore(scoreRef.current);
            continue;
          } else {
            ended = true;
            setReflexRunning(false);
            setReflexOver(true);
            const coins = Math.max(25, Math.round(scoreRef.current / 5));
            recordGameScore('orbital-reflex', 'Orbital Reflex', scoreRef.current, coins);
            break;
          }
        }
        if (ob.y < 340) remaining.push(ob);
      }
      obstacles = remaining;

      if (frame % 15 === 0 && !ended) {
        scoreRef.current += 10;
        setReflexScore(scoreRef.current);
      }

      // Draw Player Ship (Metallic Silver + Crimson Ring)
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(playerX, playerY, 18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#e4e4e7';
      ctx.beginPath();
      ctx.moveTo(playerX, playerY - 14);
      ctx.lineTo(playerX + 11, playerY + 11);
      ctx.lineTo(playerX - 11, playerY + 11);
      ctx.closePath();
      ctx.fill();

      if (!ended) rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeTab, reflexRunning]);

  function finishQuiz() {
    const res = scoreQuizAnswers(
      answers,
      QUIZ_QUESTIONS.map((q) => q.correctIndex)
    );
    setQuizResult(res);
    recordGameScore('quiz-master', 'UNIDENTIFIED Knowledge Challenge', res.correctCount, res.coinsEarned);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['hub', 'Game Library & Leaderboard'],
            ['reflex', 'Play Orbital Reflex'],
            ['quiz', 'Play Quiz Challenge'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold ${
              activeTab === id
                ? 'bg-violet-600 text-white'
                : 'bg-zinc-200 dark:bg-white/5 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'hub' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="u-glass rounded-3xl overflow-hidden flex flex-col">
              <img
                src="/assets/brand/game-car.png"
                alt="Orbital Reflex"
                referrerPolicy="no-referrer"
                className="w-full h-40 object-cover"
              />
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="font-bold text-lg">Orbital Reflex</h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Arcade lane runner. Dodge crimson barriers, collect gold orbs, and earn U-Coins.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('reflex');
                    setReflexRunning(true);
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold"
                >
                  Play Now
                </button>
              </div>
            </div>

            <div className="u-glass rounded-3xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mb-3">
                  <Award className="w-6 h-6 text-amber-400" />
                </div>
                <h3 className="font-bold text-lg">UNIDENTIFIED Quiz Challenge</h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Test your ecosystem mastery across curated questions to unlock U-Coins and Quiz Master ranking.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setQIndex(0);
                  setAnswers({});
                  setQuizResult(null);
                  setActiveTab('quiz');
                }}
                className="w-full min-h-[44px] rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold"
              >
                Start Challenge
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 u-glass rounded-3xl p-6 space-y-3">
            <h3 className="text-base font-bold flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span>Global Leaderboard</span>
            </h3>
            {leaderboard.map((entry, idx) => (
              <div
                key={entry.id}
                className="p-3 rounded-xl bg-black/30 border border-white/10 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-mono text-zinc-400 mr-2">#{idx + 1}</span>
                  <span className="font-semibold">{entry.player}</span>
                  <div className="text-[11px] text-zinc-500 mt-0.5">{entry.gameTitle}</div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="font-bold text-white">{entry.score}</div>
                  <div className="text-[11px] text-amber-400">+{entry.rewardCoins} U</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'reflex' && (
        <div className="max-w-md mx-auto u-glass rounded-3xl p-6 text-center space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-red-500" />
              <span>Orbital Reflex</span>
            </span>
            <span className="font-mono font-bold text-lg tabular-nums">Score: {reflexScore}</span>
          </div>

          <canvas
            ref={canvasRef}
            width={380}
            height={320}
            data-testid="orbital-reflex-canvas"
            className="w-full rounded-2xl border border-white/15 bg-[#07070c]"
          />

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => (laneRef.current = Math.max(0, laneRef.current - 1))}
              className="flex-1 min-h-[46px] rounded-xl bg-white/10 font-semibold text-sm"
            >
              Left
            </button>
            <button
              type="button"
              onClick={() => (laneRef.current = Math.min(2, laneRef.current + 1))}
              className="flex-1 min-h-[46px] rounded-xl bg-white/10 font-semibold text-sm"
            >
              Right
            </button>
          </div>

          {(!reflexRunning || reflexOver) && (
            <button
              type="button"
              onClick={() => setReflexRunning(true)}
              className="w-full min-h-[46px] rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm"
            >
              {reflexOver ? 'Play Again (Coins Awarded)' : 'Launch Game'}
            </button>
          )}
        </div>
      )}

      {activeTab === 'quiz' && (
        <div className="max-w-xl mx-auto u-glass rounded-3xl p-6 space-y-5">
          {quizResult ? (
            <div className="text-center space-y-4 py-4">
              <Trophy className="w-14 h-14 text-amber-400 mx-auto" />
              <h3 className="text-2xl font-bold">Challenge Completed</h3>
              <div className="text-3xl font-bold font-mono tabular-nums text-amber-400">
                {quizResult.correctCount} / {quizResult.total}
              </div>
              <p className="text-sm text-zinc-300">
                Earned +{quizResult.coinsEarned} U-Coins in your Virtual Rewards Wallet.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('hub')}
                className="min-h-[46px] px-6 rounded-xl bg-red-600 text-white font-semibold"
              >
                Continue to Leaderboard
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-zinc-400 tabular-nums">
                <span>
                  Question {qIndex + 1} of {QUIZ_QUESTIONS.length}
                </span>
                <span>{Math.round(((qIndex + 1) / QUIZ_QUESTIONS.length) * 100)}%</span>
              </div>
              <h3 className="text-lg font-bold">{QUIZ_QUESTIONS[qIndex].prompt}</h3>
              <div className="space-y-2.5">
                {QUIZ_QUESTIONS[qIndex].options.map((opt, idx) => {
                  const chosen = answers[qIndex] === idx;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [qIndex]: idx }))}
                      className={`w-full min-h-[46px] px-4 rounded-xl text-left text-sm border transition-colors ${
                        chosen
                          ? 'bg-red-600 border-red-500 text-white font-semibold'
                          : 'bg-black/40 border-white/10 text-zinc-200 hover:bg-white/5'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-end">
                {qIndex + 1 < QUIZ_QUESTIONS.length ? (
                  <button
                    type="button"
                    disabled={answers[qIndex] === undefined}
                    onClick={() => setQIndex((i) => i + 1)}
                    className="min-h-[44px] px-6 rounded-xl bg-red-600 disabled:opacity-50 text-white font-semibold text-sm"
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={answers[qIndex] === undefined}
                    onClick={finishQuiz}
                    className="min-h-[44px] px-6 rounded-xl bg-emerald-600 disabled:opacity-50 text-white font-semibold text-sm"
                  >
                    Finish & Claim U-Coins
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
