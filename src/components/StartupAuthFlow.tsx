import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import { UnidentifiedLogo } from './BrandLogo';
import { apiFetch } from '../utils/api';
import { PRESET_AVATARS, resizeImageFileToDataUrl } from '../utils/avatarHelper';
import { evaluatePasswordStrength } from '../utils/ecosystemLogic';
import type { AuthMode, StartupStage, UserProfile } from '../types/unidentified';

interface StartupAuthFlowProps {
  initialStage: StartupStage;
  initialUser: UserProfile | null;
  onComplete: (user: UserProfile) => void;
}

const INTEREST_OPTIONS = [
  'Entertainment',
  'Social',
  'Gaming',
  'Finance & Business',
  'Music & Audio',
  'AI Production',
  'News & Learning',
  'Travel & Lifestyle',
];

export function StartupAuthFlow({
  initialStage,
  initialUser,
  onComplete,
}: StartupAuthFlowProps) {
  const [stage, setStage] = useState<StartupStage>(initialStage);
  const [loadPct, setLoadPct] = useState(1);
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [user, setUser] = useState<UserProfile | null>(initialUser);

  // Sign-In / Sign-Up / Quick Username form state
  const [identifier, setIdentifier] = useState('michelleonuobia2013@gmail.com');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string>(PRESET_AVATARS[0].url);
  const [showPassword, setShowPassword] = useState(false);

  // Password recovery state
  const [recoveryStep, setRecoveryStep] = useState<'email' | 'code' | 'reset'>('email');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [previewCodeHint, setPreviewCodeHint] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');

  // Security verify state
  const [verifyStatus, setVerifyStatus] = useState<'verifying' | 'verified' | 'error'>('verifying');
  const [verifyHash, setVerifyHash] = useState<string>('');

  // Onboarding state
  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    initialUser?.interests?.length ? initialUser.interests : ['Entertainment', 'Finance & Business', 'Social']
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const passwordStrength = evaluatePasswordStrength(authMode === 'forgot-password' ? newPassword : password);

  // Loading sequence 1% -> 100%
  useEffect(() => {
    if (stage !== 'loading') return;
    setLoadPct(1);
    const interval = window.setInterval(() => {
      setLoadPct((prev) => {
        if (prev >= 100) {
          window.clearInterval(interval);
          window.setTimeout(() => {
            setStage(user ? 'security-verify' : 'welcome');
          }, 260);
          return 100;
        }
        const step = prev < 70 ? 6 : prev < 92 ? 4 : 3;
        return Math.min(100, prev + step);
      });
    }, 45);
    return () => window.clearInterval(interval);
  }, [stage, user]);

  // Real session verification on security-verify screen
  useEffect(() => {
    if (stage !== 'security-verify') return;
    let cancelled = false;
    setVerifyStatus('verifying');
    apiFetch<{ verified: boolean; integrityHash: string }>('/api/auth/verify-session', {
      method: 'POST',
    })
      .then((res) => {
        if (cancelled) return;
        setVerifyHash(res.integrityHash);
        setVerifyStatus('verified');
        window.setTimeout(() => {
          if (cancelled || !user) return;
          if (!user.onboardingCompleted) {
            setStage('onboarding');
          } else {
            onCompleteRef.current(user);
          }
        }, 700);
      })
      .catch(() => {
        if (!cancelled) setVerifyStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [stage, user]);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 256);
      setAvatarUrl(dataUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to read image.');
    } finally {
      e.target.value = '';
    }
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/auth/signin', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      setUser(res.user);
      setStage('security-verify');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoSignIn() {
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/auth/demo-signin', {
        method: 'POST',
      });
      setUser(res.user);
      setStage('security-verify');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          username: username.trim(),
          displayName: (displayName || username).trim(),
          email: email.trim(),
          password,
          avatarUrl,
        }),
      });
      setUser(res.user);
      setStage('security-verify');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickUsernameLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/auth/username-login', {
        method: 'POST',
        body: JSON.stringify({
          username: username.trim(),
          displayName: (displayName || username).trim(),
          avatarUrl,
        }),
      });
      setUser(res.user);
      setStage('security-verify');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save username profile.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRecoverySubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      if (recoveryStep === 'email') {
        const res = await apiFetch<{ message: string; previewCode?: string }>('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email: recoveryEmail }),
        });
        setPreviewCodeHint(res.previewCode || null);
        setInfoMessage(res.message);
        setRecoveryStep('code');
      } else if (recoveryStep === 'code') {
        await apiFetch('/api/auth/verify-recovery', {
          method: 'POST',
          body: JSON.stringify({ email: recoveryEmail, code: recoveryCode }),
        });
        setInfoMessage('Code verified. Choose a strong new password.');
        setRecoveryStep('reset');
      } else {
        await apiFetch('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ email: recoveryEmail, code: recoveryCode, newPassword }),
        });
        setInfoMessage('Password updated successfully. You can now sign in.');
        setAuthMode('signin');
        setIdentifier(recoveryEmail);
        setPassword('');
        setRecoveryStep('email');
        setPreviewCodeHint(null);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Recovery step failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFinishOnboarding() {
    if (!user) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/account/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          interests: selectedInterests,
          onboardingCompleted: true,
        }),
      });
      onCompleteRef.current(res.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences.');
    } finally {
      setSubmitting(false);
    }
  }

  const toggleInterest = (item: string) => {
    setSelectedInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const renderProfilePicSelector = () => (
    <div className="p-3.5 rounded-2xl bg-black/35 border border-white/10 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <img
              src={avatarUrl}
              alt="Selected profile picture"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border-2 border-red-500/60"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center">
              <Camera className="w-2.5 h-2.5" />
            </span>
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white">Profile Picture</div>
            <div className="text-[11px] text-zinc-400">Pick an avatar or upload your photo</div>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          aria-label="Upload profile picture"
          onChange={handleAvatarUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[34px] px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload</span>
        </button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
        {PRESET_AVATARS.map((preset) => {
          const selected = avatarUrl === preset.url;
          return (
            <button
              key={preset.id}
              type="button"
              aria-label={`Choose ${preset.label}`}
              onClick={() => setAvatarUrl(preset.url)}
              className={`relative w-9 h-9 rounded-full overflow-hidden border-2 shrink-0 transition-transform ${
                selected ? 'border-red-500 scale-105' : 'border-white/15 hover:border-white/40'
              }`}
            >
              <img
                src={preset.url}
                alt={preset.label}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-[#050507] text-zinc-100 relative overflow-hidden flex items-center justify-center p-4 sm:p-8">
      {/* Subtle deep-crimson obsidian radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(185,28,28,0.18)_0%,rgba(5,5,7,0.95)_58%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 left-1/2 -translate-x-1/2 w-[900px] h-[360px] rounded-full bg-red-700/10 blur-[110px]"
      />

      <div className="relative z-10 w-full max-w-md md:max-w-lg">
        {/* STAGE 1: STARTUP SCREEN */}
        {stage === 'startup' && (
          <div className="u-glass rounded-3xl p-8 sm:p-10 text-center shadow-2xl border border-white/10">
            <div className="flex justify-center mb-6">
              <UnidentifiedLogo size={108} animated />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight u-silver-text">
              UNIDENTIFIED
            </h1>
            <p className="mt-2 text-xs sm:text-sm tracking-[0.22em] text-zinc-400">
              Connect · Explore · Live · More
            </p>
            <p className="mt-5 text-base font-medium text-zinc-200">
              One App. Infinite Possibilities.
            </p>
            <div className="mt-8 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setStage('loading')}
                className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white font-semibold tracking-wide transition-all shadow-lg shadow-red-900/30 active:scale-[0.98]"
              >
                Tap to Continue
              </button>
              <button
                type="button"
                onClick={() => setStage(user ? 'security-verify' : 'auth')}
                className="w-full min-h-[44px] px-4 py-2 text-sm text-zinc-400 hover:text-white transition-colors"
              >
                Skip Intro Sequence
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2: CINEMATIC LOADING SCREEN */}
        {stage === 'loading' && (
          <div className="u-glass rounded-3xl overflow-hidden shadow-2xl border border-white/10">
            <div className="relative h-56 sm:h-64 w-full overflow-hidden">
              <img
                src="/assets/brand/skyline-banner.png"
                alt="UNIDENTIFIED night skyline"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#09090d] via-black/45 to-black/30" />
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                <UnidentifiedLogo size={72} animated />
                <h2 className="mt-4 text-2xl font-bold tracking-tight u-silver-text">
                  UNIDENTIFIED
                </h2>
                <p className="text-xs text-zinc-300 mt-1">
                  One App. Infinite Possibilities.
                </p>
              </div>
            </div>

            <div className="p-8 bg-[#09090d]/95">
              <div className="flex items-center justify-between text-sm mb-3">
                <span className="text-zinc-300 font-medium">
                  Synchronizing ecosystem modules...
                </span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {loadPct}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-zinc-800/90 overflow-hidden border border-white/5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-red-800 via-red-600 to-zinc-200 transition-all duration-75"
                  style={{ width: `${loadPct}%` }}
                />
              </div>
              <p className="mt-4 text-xs text-zinc-500 text-center">
                Cross-device session encryption and app registry ready.
              </p>
            </div>
          </div>
        )}

        {/* STAGE 3: WELCOME SCREEN */}
        {stage === 'welcome' && (
          <div className="u-glass rounded-3xl p-7 sm:p-9 shadow-2xl border border-white/10">
            <div className="flex items-center gap-4 mb-6">
              <UnidentifiedLogo size={54} />
              <div>
                <h1 className="text-2xl font-bold u-silver-text">UNIDENTIFIED</h1>
                <p className="text-xs text-zinc-400">Your World. Your Rules.</p>
              </div>
            </div>

            <div className="relative rounded-2xl overflow-hidden mb-6 border border-white/10">
              <img
                src="/assets/brand/hero-world.png"
                alt="UNIDENTIFIED digital world skyline"
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-4 flex flex-col justify-end">
                <p className="text-base font-semibold text-white">
                  A Complete Connected Ecosystem
                </p>
                <p className="text-xs text-zinc-300 mt-0.5">
                  Social, entertainment, finance, business, gaming, and UIGPT unified under one identity.
                </p>
              </div>
            </div>

            <div className="space-y-3 mb-7 text-sm text-zinc-300">
              <div className="flex items-start gap-3">
                <Check className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                <span>One authenticated account across mobile, tablet, and desktop.</span>
              </div>
              <div className="flex items-start gap-3">
                <Check className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                <span>Independent application environments with real persistent state.</span>
              </div>
              <div className="flex items-start gap-3">
                <Check className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                <span>Custom profile picture, username login, and encrypted backups.</span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setStage('auth');
                }}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white font-semibold flex items-center justify-center gap-2 transition-all"
              >
                <span>Sign In to UNIDENTIFIED</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setStage('auth');
                }}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-zinc-100 font-medium transition-colors"
              >
                Create New Account
              </button>
              <button
                type="button"
                onClick={handleDemoSignIn}
                disabled={submitting}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl text-sm text-zinc-300 hover:text-white underline underline-offset-4 transition-colors"
              >
                {submitting ? 'Starting session...' : 'Continue as Michelle (Demo Profile)'}
              </button>
            </div>
          </div>
        )}

        {/* STAGE 4: SIGN IN / SIGN UP / USERNAME & SAVE / PASSWORD RECOVERY */}
        {stage === 'auth' && (
          <div className="u-glass rounded-3xl p-7 sm:p-9 shadow-2xl border border-white/10">
            <div className="flex flex-col items-center text-center mb-5">
              <UnidentifiedLogo size={54} />
              <h1 className="mt-3 text-2xl font-bold u-silver-text">UNIDENTIFIED</h1>
              <p className="text-sm text-zinc-400 mt-1">
                {authMode === 'signin'
                  ? 'Sign in to continue'
                  : authMode === 'signup'
                    ? 'Create your universal identity'
                    : authMode === 'username'
                      ? 'Pick a username & profile picture to save'
                      : 'Account recovery & verification'}
              </p>
            </div>

            {authMode !== 'forgot-password' && (
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/50 border border-white/10 mb-5">
                {(
                  [
                    ['signin', 'Sign In'],
                    ['signup', 'Sign Up'],
                    ['username', 'Username'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setError(null);
                      setInfoMessage(null);
                      setAuthMode(mode);
                    }}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                      authMode === mode
                        ? 'bg-red-600 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-sm"
              >
                {error}
              </div>
            )}
            {infoMessage && (
              <div className="mb-4 p-3 rounded-xl bg-zinc-900 border border-zinc-600/50 text-zinc-200 text-sm">
                {infoMessage}
              </div>
            )}

            {authMode === 'signin' && (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label htmlFor="signin-id" className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Username or Email
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="signin-id"
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="username or email"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-black/50 border border-white/15 text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="signin-pw" className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="signin-pw"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full min-h-[46px] pl-10 pr-11 rounded-xl bg-black/50 border border-white/15 text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-zinc-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white font-semibold transition-all disabled:opacity-60"
                >
                  {submitting ? 'Signing In...' : 'Sign In'}
                </button>

                <button
                  type="button"
                  onClick={handleDemoSignIn}
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-zinc-200 font-medium text-sm transition-colors"
                >
                  Quick Demo Sign In (Michelle)
                </button>

                <div className="flex items-center justify-between pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setInfoMessage(null);
                      setAuthMode('forgot-password');
                    }}
                    className="text-zinc-400 hover:text-white py-2"
                  >
                    Forgot Password?
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setInfoMessage(null);
                      setAuthMode('username');
                    }}
                    className="text-red-400 hover:text-red-300 font-medium py-2"
                  >
                    Quick Username & Save
                  </button>
                </div>
              </form>
            )}

            {authMode === 'signup' && (
              <form onSubmit={handleSignUp} className="space-y-3.5">
                {renderProfilePicSelector()}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="signup-name" className="block text-xs font-medium text-zinc-400 mb-1">
                      Display Name
                    </label>
                    <input
                      id="signup-name"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Michelle"
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/50 border border-white/15 text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="signup-username" className="block text-xs font-medium text-zinc-400 mb-1">
                      Username
                    </label>
                    <input
                      id="signup-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="michelle_u"
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/50 border border-white/15 text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="signup-email" className="block text-xs font-medium text-zinc-400 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-black/50 border border-white/15 text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="signup-pw" className="block text-xs font-medium text-zinc-400 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-pw"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters with mix"
                      className="w-full min-h-[44px] pl-10 pr-11 rounded-xl bg-black/50 border border-white/15 text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-zinc-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {password.length > 0 && (
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <div className="flex gap-1 flex-1 mr-3">
                        {[1, 2, 3, 4].map((bar) => (
                          <div
                            key={bar}
                            className={`h-1 flex-1 rounded-full ${
                              passwordStrength.score >= bar
                                ? bar >= 3
                                  ? 'bg-emerald-500'
                                  : 'bg-amber-500'
                                : 'bg-zinc-800'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-zinc-400">{passwordStrength.label}</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white font-semibold transition-all disabled:opacity-60"
                >
                  {submitting ? 'Creating Account...' : 'Create Account & Save'}
                </button>
              </form>
            )}

            {authMode === 'username' && (
              <form onSubmit={handleQuickUsernameLogin} className="space-y-4">
                {renderProfilePicSelector()}

                <div>
                  <label htmlFor="quick-username" className="block text-xs font-medium text-zinc-400 mb-1">
                    Username
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="quick-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. alex_nova"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-black/50 border border-white/15 text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="quick-display" className="block text-xs font-medium text-zinc-400 mb-1">
                    Display Name (Optional)
                  </label>
                  <input
                    id="quick-display"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your display name"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-black/50 border border-white/15 text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white font-semibold transition-all disabled:opacity-60"
                >
                  {submitting ? 'Saving Profile...' : 'Save Username & Enter'}
                </button>
              </form>
            )}

            {authMode === 'forgot-password' && (
              <form onSubmit={handleRecoverySubmit} className="space-y-4">
                {recoveryStep === 'email' && (
                  <div>
                    <label htmlFor="rec-email" className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Registered Account Email
                    </label>
                    <input
                      id="rec-email"
                      type="email"
                      required
                      value={recoveryEmail}
                      onChange={(e) => setRecoveryEmail(e.target.value)}
                      placeholder="michelleonuobia2013@gmail.com"
                      className="w-full min-h-[46px] px-4 rounded-xl bg-black/50 border border-white/15 text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                )}

                {recoveryStep === 'code' && (
                  <div className="space-y-3">
                    {previewCodeHint && (
                      <div className="p-3 rounded-xl bg-zinc-900 border border-white/10 text-xs text-zinc-300">
                        Local preview code: <span className="font-mono font-bold text-white">{previewCodeHint}</span>
                      </div>
                    )}
                    <div>
                      <label htmlFor="rec-code" className="block text-xs font-medium text-zinc-400 mb-1.5">
                        6-Digit Verification Code
                      </label>
                      <input
                        id="rec-code"
                        type="text"
                        required
                        value={recoveryCode}
                        onChange={(e) => setRecoveryCode(e.target.value)}
                        placeholder="000000"
                        className="w-full min-h-[46px] px-4 rounded-xl bg-black/50 border border-white/15 text-white font-mono tracking-widest focus:outline-none focus:border-red-500"
                      />
                    </div>
                  </div>
                )}

                {recoveryStep === 'reset' && (
                  <div>
                    <label htmlFor="rec-pw" className="block text-xs font-medium text-zinc-400 mb-1.5">
                      New Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="rec-pw"
                        type="password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 8 characters with mix"
                        className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-black/50 border border-white/15 text-white focus:outline-none focus:border-red-500"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white font-semibold"
                >
                  {submitting
                    ? 'Verifying...'
                    : recoveryStep === 'email'
                      ? 'Request Verification Code'
                      : recoveryStep === 'code'
                        ? 'Verify Code'
                        : 'Update Password'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signin');
                    setRecoveryStep('email');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className="w-full min-h-[44px] text-xs text-zinc-400 hover:text-white flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* STAGE 5: SECURITY VERIFICATION PROCESS */}
        {stage === 'security-verify' && (
          <div className="u-glass rounded-3xl p-8 sm:p-10 text-center shadow-2xl border border-white/10">
            <div className="relative mx-auto w-28 h-28 flex items-center justify-center mb-6">
              <div
                aria-hidden="true"
                className={`absolute inset-0 rounded-full border-2 ${
                  verifyStatus === 'verified'
                    ? 'border-emerald-500/70'
                    : verifyStatus === 'error'
                      ? 'border-red-500'
                      : 'border-red-600/70 border-t-zinc-200 animate-spin'
                }`}
              />
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-b from-zinc-800 to-zinc-950 border border-white/15 flex items-center justify-center shadow-inner">
                <ShieldCheck
                  className={`w-10 h-10 ${
                    verifyStatus === 'verified' ? 'text-emerald-400' : 'text-zinc-200'
                  }`}
                />
              </div>
            </div>

            <h2 className="text-2xl font-bold u-silver-text">
              {verifyStatus === 'verified'
                ? 'Session Verified'
                : verifyStatus === 'error'
                  ? 'Verification Failed'
                  : 'Securing Your Information...'}
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              {verifyStatus === 'verified'
                ? `Active session verified (${verifyHash}). Entering UNIDENTIFIED.`
                : verifyStatus === 'error'
                  ? 'Could not validate your account session. Please sign in again.'
                  : 'Validating encrypted session credentials and permissions.'}
            </p>

            {verifyStatus === 'error' && (
              <button
                type="button"
                onClick={() => setStage('auth')}
                className="mt-6 px-6 min-h-[44px] rounded-xl bg-red-600 hover:bg-red-500 text-white font-medium"
              >
                Return to Sign In
              </button>
            )}
          </div>
        )}

        {/* STAGE 6: PERSONALIZED ONBOARDING */}
        {stage === 'onboarding' && (
          <div className="u-glass rounded-3xl p-7 sm:p-9 shadow-2xl border border-white/10">
            <div className="flex items-center gap-3 mb-4">
              <UnidentifiedLogo size={44} />
              <div>
                <h2 className="text-xl font-bold u-silver-text">Personalize Your World</h2>
                <p className="text-xs text-zinc-400">Choose your priority worlds for the launcher.</p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-sm">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 my-6">
              {INTEREST_OPTIONS.map((interest) => {
                const active = selectedInterests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`min-h-[46px] px-3.5 py-2.5 rounded-xl text-left text-sm font-medium border transition-all flex items-center justify-between ${
                      active
                        ? 'bg-red-600/20 border-red-500 text-white'
                        : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span className="truncate">{interest}</span>
                    {active && <Check className="w-4 h-4 text-red-400 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleFinishOnboarding}
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white font-semibold transition-all"
            >
              {submitting ? 'Saving Preferences...' : 'Enter UNIDENTIFIED Dashboard'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
