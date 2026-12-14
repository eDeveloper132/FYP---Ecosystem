import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import type { LeaveUserRole } from '../models/leave/User.js';
import type { LeaveJwtPayload } from '../types/leave.types.js';

// In-memory revoked token set to mirror Sanctum token revocation on logout
const revokedTokens = new Set<string>();

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signLeaveToken(userId: string, role: LeaveUserRole): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: LeaveJwtPayload = {
    sub: userId,
    role,
    scope: 'leave',
    iat: now,
    exp: now + env.jwtExpiresInSeconds
  };

  const headerPart = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadPart = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${headerPart}.${payloadPart}`;
  const sig = base64UrlEncode(
    createHmac('sha256', env.jwtSecret).update(signingInput).digest()
  );

  return `${signingInput}.${sig}`;
}

export function verifyLeaveToken(token: string): LeaveJwtPayload | null {
  if (revokedTokens.has(token)) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [h, p, s] = parts;
  if (!h || !p || !s) return null;

  const expected = base64UrlEncode(
    createHmac('sha256', env.jwtSecret).update(`${h}.${p}`).digest()
  );
  const a = Buffer.from(s);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(p)) as Partial<LeaveJwtPayload>;
    if (!parsed.sub || !parsed.role || parsed.scope !== 'leave' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed as LeaveJwtPayload;
  } catch {
    return null;
  }
}

export function revokeLeaveToken(token: string): void {
  revokedTokens.add(token);
  if (revokedTokens.size > 10000) {
    revokedTokens.clear();
  }
}
