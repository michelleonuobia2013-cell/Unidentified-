import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Request, Response } from 'express';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const SECRET_FILE = path.join(DATA_DIR, 'session.key');
export const SESSION_COOKIE_NAME = 'unidentified_session';

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, 'utf8').trim();
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  return generated;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function signSessionToken(sessionId: string, userId: string): string {
  const payload = Buffer.from(JSON.stringify({ sid: sessionId, uid: userId })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): { sid: string; uid: string } | null {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { sid?: string; uid?: string };
    if (!parsed.sid || !parsed.uid) return null;
    return { sid: parsed.sid, uid: parsed.uid };
  } catch {
    return null;
  }
}

export function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie;
  if (!raw) return {};
  const result: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    return token || null;
  }
  return null;
}

function isHttpsRequest(req?: Request): boolean {
  if (!req) return false;
  const proto = req.headers['x-forwarded-proto'];
  return Boolean(req.secure || (typeof proto === 'string' && proto.split(',')[0].trim() === 'https'));
}

export function setSessionCookie(res: Response, token: string, req?: Request): void {
  const secureFlags = isHttpsRequest(req) ? 'SameSite=None; Secure' : 'SameSite=Lax';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; ${secureFlags}; Max-Age=${60 * 60 * 24 * 14}`
  );
}

export function clearSessionCookie(res: Response, req?: Request): void {
  const secureFlags = isHttpsRequest(req) ? 'SameSite=None; Secure' : 'SameSite=Lax';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; ${secureFlags}; Max-Age=0`);
}

export function hashCode(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

export function detectDeviceLabel(userAgent: string | undefined): { deviceLabel: string; platform: string } {
  const ua = (userAgent || '').toLowerCase();
  if (ua.includes('iphone')) return { deviceLabel: 'iPhone Mobile', platform: 'iOS' };
  if (ua.includes('ipad')) return { deviceLabel: 'iPad Tablet', platform: 'iPadOS' };
  if (ua.includes('android')) return { deviceLabel: 'Android Device', platform: 'Android' };
  if (ua.includes('macintosh') || ua.includes('mac os')) return { deviceLabel: 'Mac Workstation', platform: 'macOS' };
  if (ua.includes('windows')) return { deviceLabel: 'Windows PC', platform: 'Windows' };
  return { deviceLabel: 'UNIDENTIFIED Web Client', platform: 'Browser' };
}
