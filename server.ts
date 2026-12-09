import crypto from 'crypto';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import {
  clearSessionCookie,
  detectDeviceLabel,
  extractBearerToken,
  hashCode,
  hashPassword,
  parseCookies,
  SESSION_COOKIE_NAME,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './server/auth';
import { createInitialUserEcosystem, loadDb, sanitizeUser, saveDb, type StoredUser } from './server/db';
import {
  buildUniversalSearchResults,
  computeTransferResult,
  evaluatePasswordStrength,
  isRecoveryTokenValid,
  validateEmail,
  validateUsername,
} from './src/utils/ecosystemLogic';
import { isValidAvatarUrl } from './src/utils/avatarHelper';
import type { ActiveSession, AppId, ContactItem, LeaderboardEntry } from './src/types/unidentified';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);

interface AuthedRequest extends Request {
  authUser?: StoredUser;
  authSession?: ActiveSession;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || '127.0.0.1';
}

function resolveSession(req: Request): { user: StoredUser; session: ActiveSession } | null {
  const bearer = extractBearerToken(req);
  const cookies = parseCookies(req);
  const rawToken = bearer || cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;
  const parsed = verifySessionToken(rawToken);
  if (!parsed) return null;

  const db = loadDb();
  const session = db.sessions.find((s) => s.id === parsed.sid && s.userId === parsed.uid);
  if (!session) return null;
  const user = db.users.find((u) => u.id === parsed.uid);
  if (!user) return null;

  session.lastActiveAt = new Date().toISOString();
  return { user, session };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const resolved = resolveSession(req);
  if (!resolved) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.authUser = resolved.user;
  req.authSession = resolved.session;
  next();
}

function createSessionForUser(
  req: Request,
  res: Response,
  user: StoredUser
): { session: ActiveSession; token: string } {
  const db = loadDb();
  const { deviceLabel, platform } = detectDeviceLabel(req.headers['user-agent']);
  const session: ActiveSession = {
    id: `sess-${crypto.randomUUID()}`,
    userId: user.id,
    deviceLabel,
    platform,
    ipAddress: getClientIp(req),
    createdAt: new Date().toISOString(),
    lastActiveAt: new Date().toISOString(),
  };
  db.sessions.unshift(session);
  const userSessions = db.sessions.filter((s) => s.userId === user.id);
  if (userSessions.length > 12) {
    const oldestIds = new Set(userSessions.slice(12).map((s) => s.id));
    db.sessions = db.sessions.filter((s) => !oldestIds.has(s.id));
  }
  saveDb(db);
  const token = signSessionToken(session.id, user.id);
  setSessionCookie(res, token, req);
  return { session, token };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'UNIDENTIFIED', timestamp: new Date().toISOString() });
  });

  // --- AUTHENTICATION & SESSIONS ---
  app.get('/api/auth/me', (req: AuthedRequest, res) => {
    const resolved = resolveSession(req);
    if (!resolved) {
      res.status(200).json({ authenticated: false, user: null });
      return;
    }
    res.json({
      authenticated: true,
      user: sanitizeUser(resolved.user),
      sessionId: resolved.session.id,
    });
  });

  app.post('/api/auth/signup', (req, res) => {
    const { username, displayName, email, password, avatarUrl } = req.body as {
      username?: string;
      displayName?: string;
      email?: string;
      password?: string;
      avatarUrl?: string;
    };
    const uCheck = validateUsername(username || '');
    if (!uCheck.valid) {
      res.status(400).json({ error: uCheck.error });
      return;
    }
    const eCheck = validateEmail(email || '');
    if (!eCheck.valid) {
      res.status(400).json({ error: eCheck.error });
      return;
    }
    const pCheck = evaluatePasswordStrength(password || '');
    if (!pCheck.valid) {
      res.status(400).json({ error: pCheck.error });
      return;
    }

    const db = loadDb();
    const normEmail = (email || '').trim().toLowerCase();
    const normUser = (username || '').trim().toLowerCase();

    if (db.users.some((u) => u.email.toLowerCase() === normEmail || u.username.toLowerCase() === normUser)) {
      res.status(409).json({ error: 'An account with this email or username already exists.' });
      return;
    }

    const safeAvatar =
      typeof avatarUrl === 'string' && isValidAvatarUrl(avatarUrl)
        ? avatarUrl.trim()
        : '/assets/brand/michelle-avatar.png';

    const userId = `user-${crypto.randomUUID()}`;
    const newUser: StoredUser = {
      id: userId,
      username: (username || '').trim(),
      displayName: (displayName || username || '').trim(),
      email: normEmail,
      avatarUrl: safeAvatar,
      level: 1,
      tier: 'Standard',
      interests: [],
      onboardingCompleted: false,
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(password || ''),
      settings: {
        theme: 'dark',
        notificationsEnabled: true,
        offlineSyncEnabled: true,
        parentalMode: false,
        reducedMotion: false,
        largeText: false,
        twoFactorEnabled: false,
        wallpaper: 'obsidian',
      },
    };

    const eco = createInitialUserEcosystem(userId, false);
    db.users.push(newUser);
    db.bankByUser[userId] = eco.bank;
    db.threadsByUser[userId] = eco.threads;
    db.contactsByUser[userId] = eco.contacts;
    db.callLogsByUser[userId] = eco.callLogs;
    db.eventsByUser[userId] = eco.events;
    db.notesByUser[userId] = eco.notes;
    db.notificationsByUser[userId] = eco.notifications;
    db.positionsByUser[userId] = [];
    saveDb(db);

    const { session, token } = createSessionForUser(req, res, newUser);
    res.status(201).json({ user: sanitizeUser(newUser), sessionId: session.id, sessionToken: token });
  });

  app.post('/api/auth/signin', (req, res) => {
    const { identifier, password } = req.body as { identifier?: string; password?: string };
    const id = (identifier || '').trim().toLowerCase();
    if (!id || !password) {
      res.status(400).json({ error: 'Username/email and password are required.' });
      return;
    }

    const db = loadDb();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === id || u.username.toLowerCase() === id
    );
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid username/email or password.' });
      return;
    }

    const { session, token } = createSessionForUser(req, res, user);
    res.json({ user: sanitizeUser(user), sessionId: session.id, sessionToken: token });
  });

  app.post('/api/auth/username-login', (req, res) => {
    const { username, displayName, avatarUrl } = req.body as {
      username?: string;
      displayName?: string;
      avatarUrl?: string;
    };
    const uCheck = validateUsername(username || '');
    if (!uCheck.valid) {
      res.status(400).json({ error: uCheck.error });
      return;
    }
    const db = loadDb();
    const cleanUsername = (username || '').trim();
    const normUser = cleanUsername.toLowerCase();
    let user = db.users.find((u) => u.username.toLowerCase() === normUser);

    if (user) {
      if (!user.passwordHash.startsWith('quick:') && user.id !== 'user-michelle') {
        res.status(409).json({
          error: 'This username is password-protected. Please use Sign In or pick another username.',
        });
        return;
      }
      if (typeof displayName === 'string' && displayName.trim().length > 0) {
        user.displayName = displayName.trim().slice(0, 40);
      }
      if (typeof avatarUrl === 'string' && isValidAvatarUrl(avatarUrl)) {
        user.avatarUrl = avatarUrl.trim();
      }
      saveDb(db);
    } else {
      const userId = `user-${crypto.randomUUID()}`;
      const safeAvatar =
        typeof avatarUrl === 'string' && isValidAvatarUrl(avatarUrl)
          ? avatarUrl.trim()
          : '/assets/brand/michelle-avatar.png';
      user = {
        id: userId,
        username: cleanUsername,
        displayName: (displayName || cleanUsername).trim().slice(0, 40),
        email: `${normUser}@unidentified.app`,
        avatarUrl: safeAvatar,
        level: 1,
        tier: 'Standard',
        interests: ['Entertainment', 'Social', 'Finance & Business'],
        onboardingCompleted: true,
        createdAt: new Date().toISOString(),
        passwordHash: `quick:${hashPassword(crypto.randomBytes(16).toString('hex'))}`,
        settings: {
          theme: 'dark',
          notificationsEnabled: true,
          offlineSyncEnabled: true,
          parentalMode: false,
          reducedMotion: false,
          largeText: false,
          twoFactorEnabled: false,
          wallpaper: 'obsidian',
        },
      };
      const eco = createInitialUserEcosystem(userId, false);
      db.users.push(user);
      db.bankByUser[userId] = eco.bank;
      db.threadsByUser[userId] = eco.threads;
      db.contactsByUser[userId] = eco.contacts;
      db.callLogsByUser[userId] = eco.callLogs;
      db.eventsByUser[userId] = eco.events;
      db.notesByUser[userId] = eco.notes;
      db.notificationsByUser[userId] = eco.notifications;
      db.positionsByUser[userId] = [];
      saveDb(db);
    }

    const { session, token } = createSessionForUser(req, res, user);
    res.json({ user: sanitizeUser(user), sessionId: session.id, sessionToken: token });
  });

  app.post('/api/auth/demo-signin', (req, res) => {
    const db = loadDb();
    const michelle = db.users.find((u) => u.id === 'user-michelle');
    if (!michelle) {
      res.status(404).json({ error: 'Demo profile unavailable.' });
      return;
    }
    const { session, token } = createSessionForUser(req, res, michelle);
    res.json({ user: sanitizeUser(michelle), sessionId: session.id, sessionToken: token });
  });

  app.post('/api/auth/signout', (req, res) => {
    const resolved = resolveSession(req);
    if (resolved) {
      const db = loadDb();
      db.sessions = db.sessions.filter((s) => s.id !== resolved.session.id);
      saveDb(db);
    }
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  app.post('/api/auth/verify-session', requireAuth, (req: AuthedRequest, res) => {
    res.json({
      verified: true,
      sessionId: req.authSession!.id,
      userId: req.authUser!.id,
      integrityHash: crypto.createHash('sha256').update(req.authSession!.id).digest('hex').slice(0, 16),
      verifiedAt: new Date().toISOString(),
    });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const { email } = req.body as { email?: string };
    const eCheck = validateEmail(email || '');
    if (!eCheck.valid) {
      res.status(400).json({ error: eCheck.error });
      return;
    }
    const db = loadDb();
    const normEmail = (email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normEmail);
    if (!user) {
      res.status(404).json({ error: 'No UNIDENTIFIED account found for that email address.' });
      return;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    db.recoveryRecords = db.recoveryRecords.filter((r) => r.userId !== user.id);
    db.recoveryRecords.push({
      userId: user.id,
      email: normEmail,
      codeHash: hashCode(code),
      expiresAt,
      verified: false,
    });
    saveDb(db);

    res.json({
      ok: true,
      deliveryMode: 'local_preview',
      message: 'Verification code generated (local preview — external SMTP provider not configured).',
      previewCode: code,
      expiresAt,
    });
  });

  app.post('/api/auth/verify-recovery', (req, res) => {
    const { email, code } = req.body as { email?: string; code?: string };
    const normEmail = (email || '').trim().toLowerCase();
    const db = loadDb();
    const record = db.recoveryRecords.find((r) => r.email === normEmail);
    if (!record || !isRecoveryTokenValid(record.expiresAt)) {
      res.status(400).json({ error: 'Recovery code has expired or does not exist.' });
      return;
    }
    if (hashCode((code || '').trim()) !== record.codeHash) {
      res.status(400).json({ error: 'Invalid 6-digit verification code.' });
      return;
    }
    record.verified = true;
    saveDb(db);
    res.json({ verified: true });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const { email, code, newPassword } = req.body as { email?: string; code?: string; newPassword?: string };
    const pCheck = evaluatePasswordStrength(newPassword || '');
    if (!pCheck.valid) {
      res.status(400).json({ error: pCheck.error });
      return;
    }
    const normEmail = (email || '').trim().toLowerCase();
    const db = loadDb();
    const record = db.recoveryRecords.find((r) => r.email === normEmail);
    if (!record || !record.verified || !isRecoveryTokenValid(record.expiresAt)) {
      res.status(400).json({ error: 'Verify your recovery code before resetting your password.' });
      return;
    }
    if (hashCode((code || '').trim()) !== record.codeHash) {
      res.status(400).json({ error: 'Verification code mismatch.' });
      return;
    }
    const user = db.users.find((u) => u.id === record.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword || '');
    db.recoveryRecords = db.recoveryRecords.filter((r) => r.userId !== user.id);
    // Revoke existing sessions on password reset
    db.sessions = db.sessions.filter((s) => s.userId !== user.id);
    saveDb(db);
    res.json({ ok: true, message: 'Password updated and previous sessions signed out.' });
  });

  app.get('/api/auth/sessions', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const currentId = req.authSession!.id;
    const list = db.sessions
      .filter((s) => s.userId === req.authUser!.id)
      .map((s) => ({ ...s, isCurrent: s.id === currentId }));
    res.json({ sessions: list });
  });

  app.delete('/api/auth/sessions/:sessionId', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const targetId = req.params.sessionId;
    const exists = db.sessions.find((s) => s.id === targetId && s.userId === req.authUser!.id);
    if (!exists) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    db.sessions = db.sessions.filter((s) => !(s.id === targetId && s.userId === req.authUser!.id));
    saveDb(db);
    if (targetId === req.authSession!.id) {
      clearSessionCookie(res, req);
    }
    res.json({ ok: true, revokedCurrent: targetId === req.authSession!.id });
  });

  // --- ACCOUNT PROFILE & SETTINGS ---
  app.patch('/api/account/profile', requireAuth, (req: AuthedRequest, res) => {
    const { displayName, username, avatarUrl, interests, onboardingCompleted } = req.body as {
      displayName?: string;
      username?: string;
      avatarUrl?: string;
      interests?: string[];
      onboardingCompleted?: boolean;
    };
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUser!.id)!;

    if (typeof username === 'string' && username.trim() !== user.username) {
      const uCheck = validateUsername(username);
      if (!uCheck.valid) {
        res.status(400).json({ error: uCheck.error });
        return;
      }
      const normNext = username.trim().toLowerCase();
      if (db.users.some((u) => u.id !== user.id && u.username.toLowerCase() === normNext)) {
        res.status(409).json({ error: 'That username is already taken.' });
        return;
      }
      user.username = username.trim();
    }

    if (typeof displayName === 'string' && displayName.trim().length > 0) {
      user.displayName = displayName.trim().slice(0, 40);
    }
    if (typeof avatarUrl === 'string') {
      if (!isValidAvatarUrl(avatarUrl)) {
        res.status(400).json({ error: 'Unsupported profile picture format or size.' });
        return;
      }
      user.avatarUrl = avatarUrl.trim();
    }
    if (Array.isArray(interests)) {
      user.interests = interests.slice(0, 10);
    }
    if (typeof onboardingCompleted === 'boolean') {
      user.onboardingCompleted = onboardingCompleted;
    }
    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.patch('/api/account/settings', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUser!.id)!;
    user.settings = { ...user.settings, ...(req.body || {}) };
    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/account/change-password', requireAuth, (req: AuthedRequest, res) => {
    const { currentPassword, newPassword } = req.body as { currentPassword?: string; newPassword?: string };
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUser!.id)!;
    if (!verifyPassword(currentPassword || '', user.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    const check = evaluatePasswordStrength(newPassword || '');
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }
    user.passwordHash = hashPassword(newPassword || '');
    saveDb(db);
    res.json({ ok: true });
  });

  app.get('/api/account/backup', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const uid = req.authUser!.id;
    res.json({
      exportedAt: new Date().toISOString(),
      profile: sanitizeUser(req.authUser!),
      bank: db.bankByUser[uid],
      contacts: db.contactsByUser[uid] || [],
      events: db.eventsByUser[uid] || [],
      notes: db.notesByUser[uid] || [],
      installedApps: db.apps.filter((a) => a.installed).map((a) => a.id),
    });
  });

  // --- UI STORE & UNIVERSAL SEARCH ---
  app.get('/api/apps', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ apps: db.apps });
  });

  app.post('/api/apps/:appId/install', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const target = db.apps.find((a) => a.id === req.params.appId);
    if (!target) {
      res.status(404).json({ error: 'Application not found in UI Store.' });
      return;
    }
    target.installed = true;
    target.updateAvailable = false;
    saveDb(db);
    res.json({ app: target, apps: db.apps });
  });

  app.post('/api/apps/:appId/uninstall', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const target = db.apps.find((a) => a.id === req.params.appId);
    if (!target) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (target.featuredInCore) {
      res.status(400).json({ error: 'Core ecosystem modules cannot be uninstalled.' });
      return;
    }
    target.installed = false;
    saveDb(db);
    res.json({ app: target, apps: db.apps });
  });

  app.post('/api/apps/:appId/review', requireAuth, (req: AuthedRequest, res) => {
    const { rating, comment } = req.body as { rating?: number; comment?: string };
    const db = loadDb();
    const target = db.apps.find((a) => a.id === req.params.appId);
    if (!target) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const cleanRating = Math.max(1, Math.min(5, Number(rating || 5)));
    if (!comment || !comment.trim()) {
      res.status(400).json({ error: 'Please write a short review comment.' });
      return;
    }
    target.reviews.unshift({
      id: `rev-${crypto.randomUUID()}`,
      author: req.authUser!.displayName,
      rating: cleanRating,
      comment: comment.trim().slice(0, 280),
      createdAt: new Date().toISOString().slice(0, 10),
    });
    target.reviewCount += 1;
    saveDb(db);
    res.json({ app: target });
  });

  app.get('/api/search', requireAuth, (req: AuthedRequest, res) => {
    const q = String(req.query.q || '');
    const db = loadDb();
    const uid = req.authUser!.id;
    const results = buildUniversalSearchResults({
      query: q,
      apps: db.apps,
      videos: db.videos,
      tracks: db.tracks,
      contacts: db.contactsByUser[uid] || [],
      products: db.products,
    });
    res.json({ results });
  });

  // --- BANK & VIRTUAL WALLET ---
  app.get('/api/bank', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const uid = req.authUser!.id;
    res.json({ bank: db.bankByUser[uid] || createInitialUserEcosystem(uid).bank });
  });

  app.post('/api/bank/transfer', requireAuth, (req: AuthedRequest, res) => {
    const { recipient, amount, note } = req.body as { recipient?: string; amount?: number; note?: string };
    const db = loadDb();
    const uid = req.authUser!.id;
    const bank = db.bankByUser[uid];
    const result = computeTransferResult({
      currentBalance: bank.sandboxBalanceNgn,
      amount: Number(amount),
      recipient: recipient || '',
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    bank.sandboxBalanceNgn = result.nextBalance;
    bank.transactions.unshift({
      id: `tx-${crypto.randomUUID()}`,
      type: 'debit',
      ledger: 'sandbox_bank',
      title: note?.trim() ? note.trim() : `Transfer to ${recipient!.trim()}`,
      counterparty: recipient!.trim(),
      amount: result.normalizedAmount,
      currency: 'NGN',
      category: 'Sandbox Transfer',
      createdAt: new Date().toISOString(),
      reference: `UNI-SBX-${Math.floor(100000 + Math.random() * 899999)}`,
    });
    saveDb(db);
    res.json({ bank });
  });

  app.post('/api/wallet/claim-daily', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const uid = req.authUser!.id;
    const bank = db.bankByUser[uid];
    const today = new Date().toISOString().slice(0, 10);
    if (bank.lastDailyClaimDate === today) {
      res.status(400).json({ error: 'Today’s daily reward has already been claimed.' });
      return;
    }
    bank.lastDailyClaimDate = today;
    bank.dailyStreak += 1;
    const reward = 100 + Math.min(bank.dailyStreak * 15, 150);
    bank.virtualCoins += reward;
    bank.transactions.unshift({
      id: `tx-${crypto.randomUUID()}`,
      type: 'credit',
      ledger: 'virtual_wallet',
      title: `Daily Check-in Streak (Day ${bank.dailyStreak})`,
      counterparty: 'UNIDENTIFIED Rewards',
      amount: reward,
      currency: 'UCOINS',
      category: 'Daily Rewards',
      createdAt: new Date().toISOString(),
      reference: `UNI-VRT-${Math.floor(100000 + Math.random() * 899999)}`,
    });
    saveDb(db);
    res.json({ bank, reward });
  });

  // --- MESSAGES & PHONE ---
  app.get('/api/messages', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const uid = req.authUser!.id;
    res.json({ threads: db.threadsByUser[uid] || [] });
  });

  app.post('/api/messages/:threadId', requireAuth, (req: AuthedRequest, res) => {
    const { text, type, durationSec } = req.body as {
      text?: string;
      type?: 'text' | 'voice' | 'media';
      durationSec?: number;
    };
    const db = loadDb();
    const uid = req.authUser!.id;
    const threads = db.threadsByUser[uid] || [];
    const thread = threads.find((t) => t.id === req.params.threadId);
    if (!thread) {
      res.status(404).json({ error: 'Conversation thread not found.' });
      return;
    }
    const cleanText = (text || '').trim();
    if (!cleanText) {
      res.status(400).json({ error: 'Message content cannot be empty.' });
      return;
    }
    thread.messages.push({
      id: `msg-${crypto.randomUUID()}`,
      senderId: uid,
      senderName: req.authUser!.displayName,
      text: cleanText,
      type: type || 'text',
      durationSec,
      status: 'delivered',
      createdAt: new Date().toISOString(),
    });
    thread.lastActivityAt = new Date().toISOString();
    thread.unreadCount = 0;
    saveDb(db);
    res.json({ thread, threads });
  });

  app.post('/api/messages/thread', requireAuth, (req: AuthedRequest, res) => {
    const { title, handle } = req.body as { title?: string; handle?: string };
    if (!title?.trim()) {
      res.status(400).json({ error: 'Recipient name is required.' });
      return;
    }
    const db = loadDb();
    const uid = req.authUser!.id;
    const threads = db.threadsByUser[uid] || [];
    const created = {
      id: `thr-${crypto.randomUUID()}`,
      title: title.trim(),
      handle: (handle || `@${title.trim().toLowerCase().replace(/\s+/g, '.')}`).trim(),
      isGroup: false,
      unreadCount: 0,
      lastActivityAt: new Date().toISOString(),
      messages: [],
    };
    threads.unshift(created);
    db.threadsByUser[uid] = threads;
    saveDb(db);
    res.status(201).json({ thread: created, threads });
  });

  app.get('/api/phone', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const uid = req.authUser!.id;
    res.json({
      contacts: db.contactsByUser[uid] || [],
      callLogs: db.callLogsByUser[uid] || [],
    });
  });

  app.post('/api/phone/call', requireAuth, (req: AuthedRequest, res) => {
    const { phone, contactName, durationSec } = req.body as {
      phone?: string;
      contactName?: string;
      durationSec?: number;
    };
    if (!phone || phone.trim().length < 4) {
      res.status(400).json({ error: 'Enter a valid number or platform handle.' });
      return;
    }
    const db = loadDb();
    const uid = req.authUser!.id;
    const contacts = db.contactsByUser[uid] || [];
    const match = contacts.find((c) => c.phone.replace(/\s+/g, '') === phone.replace(/\s+/g, ''));
    const entry = {
      id: `call-${crypto.randomUUID()}`,
      contactName: contactName || match?.name || phone.trim(),
      phone: phone.trim(),
      direction: 'outgoing' as const,
      channel: match ? ('unidentified_voip' as const) : ('pstn_requires_carrier' as const),
      durationSec: Math.max(0, Number(durationSec || 12)),
      createdAt: new Date().toISOString(),
    };
    const logs = db.callLogsByUser[uid] || [];
    logs.unshift(entry);
    db.callLogsByUser[uid] = logs;
    saveDb(db);
    res.json({ call: entry, callLogs: logs });
  });

  app.post('/api/phone/contacts', requireAuth, (req: AuthedRequest, res) => {
    const { name, phone, handle, company } = req.body as {
      name?: string;
      phone?: string;
      handle?: string;
      company?: string;
    };
    if (!name?.trim() || !phone?.trim()) {
      res.status(400).json({ error: 'Contact name and phone number are required.' });
      return;
    }
    const db = loadDb();
    const uid = req.authUser!.id;
    const contacts = db.contactsByUser[uid] || [];
    const created: ContactItem = {
      id: `c-${crypto.randomUUID()}`,
      name: name.trim(),
      phone: phone.trim(),
      handle: (handle || `@${name.trim().toLowerCase().replace(/\s+/g, '.')}`).trim(),
      company: company?.trim() || undefined,
      favorite: false,
    };
    contacts.unshift(created);
    db.contactsByUser[uid] = contacts;
    saveDb(db);
    res.status(201).json({ contact: created, contacts });
  });

  // --- YOUTUBE, TIKTOK, INSTAGRAM, FACEBOOK, MUSIC ---
  app.get('/api/media/youtube', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ videos: db.videos });
  });

  app.post('/api/media/youtube/:id/comment', requireAuth, (req: AuthedRequest, res) => {
    const { text } = req.body as { text?: string };
    if (!text?.trim()) {
      res.status(400).json({ error: 'Comment cannot be empty.' });
      return;
    }
    const db = loadDb();
    const video = db.videos.find((v) => v.id === req.params.id);
    if (!video) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    video.comments.unshift({
      id: `vc-${crypto.randomUUID()}`,
      author: req.authUser!.displayName,
      text: text.trim(),
      createdAt: 'Just now',
    });
    saveDb(db);
    res.json({ video });
  });

  app.post('/api/media/youtube/:id/offline', requireAuth, (req, res) => {
    const db = loadDb();
    const video = db.videos.find((v) => v.id === req.params.id);
    if (!video) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    if (!video.offlinePermitted) {
      res.status(403).json({ error: 'Content owner has not authorized offline caching for this video.' });
      return;
    }
    video.savedOffline = !video.savedOffline;
    saveDb(db);
    res.json({ video });
  });

  app.get('/api/media/tiktok', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ shorts: db.shorts });
  });

  app.post('/api/media/tiktok/:id/like', requireAuth, (req, res) => {
    const db = loadDb();
    const short = db.shorts.find((s) => s.id === req.params.id);
    if (!short) {
      res.status(404).json({ error: 'Short video not found.' });
      return;
    }
    short.likedByMe = !short.likedByMe;
    short.likes += short.likedByMe ? 1 : -1;
    saveDb(db);
    res.json({ short });
  });

  app.post('/api/media/tiktok/:id/comment', requireAuth, (req: AuthedRequest, res) => {
    const { text } = req.body as { text?: string };
    if (!text?.trim()) {
      res.status(400).json({ error: 'Comment cannot be empty.' });
      return;
    }
    const db = loadDb();
    const short = db.shorts.find((s) => s.id === req.params.id);
    if (!short) {
      res.status(404).json({ error: 'Short video not found.' });
      return;
    }
    short.comments.unshift({
      id: `sc-${crypto.randomUUID()}`,
      author: req.authUser!.displayName,
      text: text.trim(),
      createdAt: 'Just now',
    });
    saveDb(db);
    res.json({ short });
  });

  app.get('/api/social/posts', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ posts: db.posts });
  });

  app.post('/api/social/posts', requireAuth, (req: AuthedRequest, res) => {
    const { platform, caption, location } = req.body as {
      platform?: 'instagram' | 'facebook';
      caption?: string;
      location?: string;
    };
    if (!caption?.trim()) {
      res.status(400).json({ error: 'Post caption cannot be empty.' });
      return;
    }
    const db = loadDb();
    const post = {
      id: `post-${crypto.randomUUID()}`,
      platform: platform || 'facebook',
      author: req.authUser!.displayName,
      handle: `@${req.authUser!.username}`,
      location: location?.trim() || 'Lagos, Nigeria',
      caption: caption.trim(),
      likes: 1,
      likedByMe: true,
      createdAt: 'Just now',
      comments: [],
    };
    db.posts.unshift(post);
    saveDb(db);
    res.status(201).json({ post, posts: db.posts });
  });

  app.post('/api/social/posts/:id/like', requireAuth, (req, res) => {
    const db = loadDb();
    const post = db.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    post.likedByMe = !post.likedByMe;
    post.likes += post.likedByMe ? 1 : -1;
    saveDb(db);
    res.json({ post });
  });

  app.post('/api/social/posts/:id/comment', requireAuth, (req: AuthedRequest, res) => {
    const { text } = req.body as { text?: string };
    if (!text?.trim()) {
      res.status(400).json({ error: 'Comment cannot be empty.' });
      return;
    }
    const db = loadDb();
    const post = db.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    post.comments.push({
      id: `pc-${crypto.randomUUID()}`,
      author: req.authUser!.displayName,
      text: text.trim(),
      createdAt: 'Just now',
    });
    saveDb(db);
    res.json({ post });
  });

  // --- BUSINESS & TRADING ---
  app.get('/api/business', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ products: db.products, orders: db.orders });
  });

  app.post('/api/business/products', requireAuth, (req, res) => {
    const { name, category, priceNgn, stock } = req.body as {
      name?: string;
      category?: string;
      priceNgn?: number;
      stock?: number;
    };
    if (!name?.trim() || !priceNgn || priceNgn <= 0) {
      res.status(400).json({ error: 'Valid product name and positive price are required.' });
      return;
    }
    const db = loadDb();
    const prod = {
      id: `prod-${crypto.randomUUID()}`,
      name: name.trim(),
      category: (category || 'General').trim(),
      priceNgn: Math.round(Number(priceNgn)),
      stock: Math.max(0, Math.round(Number(stock || 10))),
      active: true,
      salesCount: 0,
    };
    db.products.unshift(prod);
    saveDb(db);
    res.status(201).json({ product: prod, products: db.products });
  });

  app.patch('/api/business/orders/:id', requireAuth, (req, res) => {
    const { status } = req.body as { status?: 'pending' | 'processing' | 'fulfilled' };
    const db = loadDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (status) order.status = status;
    saveDb(db);
    res.json({ order, orders: db.orders });
  });

  app.get('/api/trading', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const uid = req.authUser!.id;
    res.json({ tickers: db.tickers, positions: db.positionsByUser[uid] || [] });
  });

  app.post('/api/trading/order', requireAuth, (req: AuthedRequest, res) => {
    const { symbol, side, quantity } = req.body as { symbol?: string; side?: 'buy' | 'sell'; quantity?: number };
    const db = loadDb();
    const ticker = db.tickers.find((t) => t.symbol === symbol);
    if (!ticker) {
      res.status(404).json({ error: 'Market symbol not found.' });
      return;
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      res.status(400).json({ error: 'Order quantity must be greater than zero.' });
      return;
    }
    const uid = req.authUser!.id;
    const list = db.positionsByUser[uid] || [];
    const pos = {
      id: `pos-${crypto.randomUUID()}`,
      symbol: ticker.symbol,
      side: side === 'sell' ? ('sell' as const) : ('buy' as const),
      quantity: qty,
      entryPriceUsd: ticker.priceUsd,
      createdAt: new Date().toISOString(),
    };
    list.unshift(pos);
    db.positionsByUser[uid] = list;
    saveDb(db);
    res.status(201).json({ position: pos, positions: list });
  });

  // --- MUSIC ---
  app.get('/api/music', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ tracks: db.tracks });
  });

  app.post('/api/music/:id/toggle-save', requireAuth, (req, res) => {
    const db = loadDb();
    const track = db.tracks.find((t) => t.id === req.params.id);
    if (!track) {
      res.status(404).json({ error: 'Track not found.' });
      return;
    }
    track.savedOffline = !track.savedOffline;
    saveDb(db);
    res.json({ track, tracks: db.tracks });
  });

  // --- GAMES & LEADERBOARD ---
  app.get('/api/games', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ leaderboard: db.leaderboard });
  });

  app.post('/api/games/score', requireAuth, (req: AuthedRequest, res) => {
    const { gameId, gameTitle, score, rewardCoins } = req.body as {
      gameId?: string;
      gameTitle?: string;
      score?: number;
      rewardCoins?: number;
    };
    const db = loadDb();
    const uid = req.authUser!.id;
    const cleanCoins = Math.max(0, Math.min(2000, Math.round(Number(rewardCoins || 0))));
    const entry: LeaderboardEntry = {
      id: `lb-${crypto.randomUUID()}`,
      player: req.authUser!.displayName,
      gameId: gameId || 'orbital-reflex',
      gameTitle: gameTitle || 'Orbital Reflex',
      score: Math.round(Number(score || 0)),
      rewardCoins: cleanCoins,
      achievedAt: new Date().toISOString().slice(0, 10),
    };
    db.leaderboard.unshift(entry);
    db.leaderboard = db.leaderboard.sort((a, b) => b.score - a.score).slice(0, 20);

    if (cleanCoins > 0) {
      const bank = db.bankByUser[uid];
      bank.virtualCoins += cleanCoins;
      bank.transactions.unshift({
        id: `tx-${crypto.randomUUID()}`,
        type: 'credit',
        ledger: 'virtual_wallet',
        title: `${entry.gameTitle} Reward`,
        counterparty: 'UNIDENTIFIED Play',
        amount: cleanCoins,
        currency: 'UCOINS',
        category: 'Gaming Rewards',
        createdAt: new Date().toISOString(),
        reference: `UNI-VRT-${Math.floor(100000 + Math.random() * 899999)}`,
      });
    }
    saveDb(db);
    res.json({ leaderboard: db.leaderboard, bank: db.bankByUser[uid] });
  });

  // --- PRODUCTIVITY (CALENDAR, NOTES, NOTIFICATIONS) ---
  app.get('/api/productivity', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const uid = req.authUser!.id;
    res.json({
      events: db.eventsByUser[uid] || [],
      notes: db.notesByUser[uid] || [],
    });
  });

  app.post('/api/productivity/events', requireAuth, (req: AuthedRequest, res) => {
    const { title, date, time, category } = req.body as {
      title?: string;
      date?: string;
      time?: string;
      category?: 'Work' | 'Personal' | 'Ecosystem';
    };
    if (!title?.trim() || !date?.trim()) {
      res.status(400).json({ error: 'Event title and date are required.' });
      return;
    }
    const db = loadDb();
    const uid = req.authUser!.id;
    const events = db.eventsByUser[uid] || [];
    events.unshift({
      id: `ev-${crypto.randomUUID()}`,
      title: title.trim(),
      date: date.trim(),
      time: (time || '09:00').trim(),
      category: category || 'Personal',
    });
    db.eventsByUser[uid] = events;
    saveDb(db);
    res.status(201).json({ events });
  });

  app.post('/api/productivity/notes', requireAuth, (req: AuthedRequest, res) => {
    const { title, content, folder } = req.body as {
      title?: string;
      content?: string;
      folder?: 'Personal' | 'Business' | 'Cloud Drafts';
    };
    if (!title?.trim()) {
      res.status(400).json({ error: 'Note title is required.' });
      return;
    }
    const db = loadDb();
    const uid = req.authUser!.id;
    const notes = db.notesByUser[uid] || [];
    notes.unshift({
      id: `note-${crypto.randomUUID()}`,
      title: title.trim(),
      content: (content || '').trim(),
      folder: folder || 'Personal',
      updatedAt: new Date().toISOString(),
      synced: true,
    });
    db.notesByUser[uid] = notes;
    saveDb(db);
    res.status(201).json({ notes });
  });

  app.delete('/api/productivity/notes/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const uid = req.authUser!.id;
    db.notesByUser[uid] = (db.notesByUser[uid] || []).filter((n) => n.id !== req.params.id);
    saveDb(db);
    res.json({ notes: db.notesByUser[uid] });
  });

  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const uid = req.authUser!.id;
    res.json({ notifications: db.notificationsByUser[uid] || [] });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const uid = req.authUser!.id;
    const list = db.notificationsByUser[uid] || [];
    for (const n of list) n.read = true;
    saveDb(db);
    res.json({ notifications: list });
  });

  // --- UIGPT (SERVER-SIDE @google/genai) ---
  app.post('/api/uigpt/generate', requireAuth, async (req: AuthedRequest, res) => {
    const { prompt, mode } = req.body as {
      prompt?: string;
      mode?: 'assistant' | 'writer' | 'research' | 'cinema';
    };
    if (!prompt?.trim()) {
      res.status(400).json({ error: 'Please enter a prompt for UIGPT.' });
      return;
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'UIGPT requires a configured GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const modeInstructions: Record<string, string> = {
      assistant:
        'You are UIGPT inside the UNIDENTIFIED ecosystem. Provide crisp, direct, practical answers tailored to the user.',
      writer:
        'You are UIGPT Writing Studio. Draft polished, structured articles, speeches, stories, or scripts with clear headings.',
      research:
        'You are UIGPT Research Analyst. Deliver structured executive briefs with key findings, trade-offs, and actionable next steps.',
      cinema:
        'You are UIGPT Movie & Video Production Director. Generate detailed scene-by-scene shot lists, camera framing, lighting, dialogue, and sound cues. Note clearly that rendering actual video/image frames requires enabling a paid media tier key.',
    };

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt.trim(),
        config: {
          systemInstruction: modeInstructions[mode || 'assistant'] || modeInstructions.assistant,
        },
      });
      res.json({ text: response.text || 'No text returned from model.', mode: mode || 'assistant' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate UIGPT response.';
      res.status(502).json({ error: message });
    }
  });

  // --- VITE / STATIC SERVING ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`UNIDENTIFIED ecosystem server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start UNIDENTIFIED server:', err);
  process.exit(1);
});

export type { AppId };
