import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  Laptop,
  LogOut,
  Monitor,
  Shield,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { PRESET_AVATARS, resizeImageFileToDataUrl } from '../../utils/avatarHelper';
import type { ActiveSession, UserProfile } from '../../types/unidentified';

interface SettingsAppProps {
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onSignOut: () => void;
}

export function SettingsApp({ user, onUserUpdated, onSignOut }: SettingsAppProps) {
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDisplayName(user.displayName);
    setUsername(user.username);
    setAvatarUrl(user.avatarUrl);
  }, [user.displayName, user.username, user.avatarUrl]);

  useEffect(() => {
    apiFetch<{ sessions: ActiveSession[] }>('/api/auth/sessions')
      .then((res) => setSessions(res.sessions))
      .catch(() => {})
      .finally(() => setLoadingSessions(false));
  }, []);

  async function updateSetting<K extends keyof UserProfile['settings']>(
    key: K,
    value: UserProfile['settings'][K]
  ) {
    setError(null);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/account/settings', {
        method: 'PATCH',
        body: JSON.stringify({ [key]: value }),
      });
      onUserUpdated(res.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update setting.');
    }
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 256);
      setAvatarUrl(dataUrl);
      setStatusMsg('Profile picture selected. Click "Save Profile" to apply.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      e.target.value = '';
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setSavingProfile(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/account/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName: displayName.trim(),
          username: username.trim(),
          avatarUrl,
        }),
      });
      onUserUpdated(res.user);
      setStatusMsg('Profile picture and account details saved across all devices.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    try {
      await apiFetch('/api/account/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setStatusMsg('Password updated securely.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Password change failed.');
    }
  }

  async function handleRevokeSession(sessionId: string) {
    try {
      const res = await apiFetch<{ revokedCurrent: boolean }>(`/api/auth/sessions/${sessionId}`, {
        method: 'DELETE',
      });
      if (res.revokedCurrent) {
        onSignOut();
      } else {
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));
        setStatusMsg('Session revoked.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not revoke session.');
    }
  }

  async function handleExportBackup() {
    try {
      const data = await apiFetch<Record<string, unknown>>('/api/account/backup');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `unidentified-backup-${user.username}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg('Encrypted ecosystem snapshot downloaded.');
    } catch {
      setError('Failed to export backup.');
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-sm">
          {statusMsg}
        </div>
      )}
      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Picture, Username & Save + Password */}
        <div className="lg:col-span-6 space-y-6">
          <form onSubmit={handleSaveProfile} className="u-glass rounded-3xl p-6 space-y-5">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <img
                  src={avatarUrl}
                  alt={displayName || user.displayName}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-full object-cover border-2 border-red-500/60 shadow-lg"
                />
                <button
                  type="button"
                  aria-label="Change profile picture"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-red-600 hover:bg-red-500 text-white border-2 border-[#08080c] flex items-center justify-center shadow"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold truncate">{user.displayName}</h2>
                <p className="text-xs text-zinc-400 truncate">
                  @{user.username} · {user.email}
                </p>
                <div className="mt-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    aria-label="Upload profile photo"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                  </button>
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-zinc-400 mb-2">Choose Quick Avatar</div>
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {PRESET_AVATARS.map((preset) => {
                  const selected = avatarUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-label={`Select ${preset.label} avatar`}
                      onClick={() => setAvatarUrl(preset.url)}
                      className={`relative w-11 h-11 rounded-full overflow-hidden border-2 shrink-0 transition-transform ${
                        selected ? 'border-red-500 scale-105' : 'border-white/15 hover:border-white/40'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {selected && (
                        <span className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          <Check className="w-4 h-4 text-white" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-medium text-zinc-400 mb-1">
                  Display Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/15 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-username" className="block text-xs font-medium text-zinc-400 mb-1">
                  Username
                </label>
                <input
                  id="prof-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/15 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-[44px] px-5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
              <button
                type="button"
                onClick={handleExportBackup}
                className="min-h-[44px] px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-medium inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Export Backup</span>
              </button>
            </div>
          </form>

          <form onSubmit={handleChangePassword} className="u-glass rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold flex items-center gap-2">
              <Shield className="w-4 h-4 text-red-500" />
              <span>Security & Password</span>
            </h3>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/15 text-sm"
            />
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (8+ chars, mixed)"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/15 text-sm"
            />
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-semibold"
            >
              Update Password
            </button>
          </form>
        </div>

        {/* Preferences & Active Sessions */}
        <div className="lg:col-span-6 space-y-6">
          <div className="u-glass rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold">Preferences & Accessibility</h3>
            {(
              [
                ['theme', 'Dark Obsidian Appearance', user.settings.theme === 'dark'],
                ['notificationsEnabled', 'Ecosystem Notifications', user.settings.notificationsEnabled],
                ['offlineSyncEnabled', 'Offline Draft & Media Sync', user.settings.offlineSyncEnabled],
                ['parentalMode', 'Parental & Age Restrictions', user.settings.parentalMode],
                ['reducedMotion', 'Reduced Motion Mode', user.settings.reducedMotion],
                ['largeText', 'Larger Readable Typography', user.settings.largeText],
              ] as const
            ).map(([key, label, checked]) => (
              <label
                key={key}
                className="flex items-center justify-between py-2 border-b last:border-0 border-white/10 cursor-pointer"
              >
                <span className="text-sm">{label}</span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => {
                    if (key === 'theme') {
                      updateSetting('theme', e.target.checked ? 'dark' : 'light');
                    } else {
                      updateSetting(key, e.target.checked);
                    }
                  }}
                  className="w-5 h-5 accent-red-600"
                />
              </label>
            ))}
          </div>

          <div className="u-glass rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Active Account Sessions</h3>
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[38px] px-3.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>

            {loadingSessions ? (
              <div className="text-xs text-zinc-400">Loading active sessions...</div>
            ) : (
              <div className="space-y-2.5">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-black/30 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {s.platform === 'iOS' || s.platform === 'Android' ? (
                        <Smartphone className="w-4 h-4 text-zinc-400 shrink-0" />
                      ) : s.platform === 'macOS' ? (
                        <Laptop className="w-4 h-4 text-zinc-400 shrink-0" />
                      ) : (
                        <Monitor className="w-4 h-4 text-zinc-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">
                          {s.deviceLabel} {s.isCurrent ? '(Current)' : ''}
                        </div>
                        <div className="text-xs text-zinc-500 truncate">
                          {s.platform} · {s.ipAddress}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={`Revoke session on ${s.deviceLabel}`}
                      onClick={() => handleRevokeSession(s.id)}
                      className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-red-600/20 flex items-center justify-center text-zinc-400 hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
