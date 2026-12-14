import crypto from 'node:crypto';
import { env } from '../config/env.js';
import type { InventoryUserType } from '../models/inventory/AuthUser.js';
import type { InventoryTokenPayload } from '../types/inventory.types.js';

const revokedTokens = new Set<string>();

function base64UrlEncode(input: string | Buffer): string {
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

export function signInventoryToken(
  userId: string,
  username: string,
  userType: InventoryUserType
): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload: InventoryTokenPayload = {
    sub: userId,
    username,
    user_type: userType,
    scope: 'inventory',
    iat: now,
    exp: now + env.jwtExpiresInSeconds
  };
  const body = base64UrlEncode(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const sig = crypto
    .createHmac('sha256', env.jwtSecret)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${data}.${sig}`;
}

export function verifyInventoryToken(token: string): InventoryTokenPayload | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  if (!header || !body || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', env.jwtSecret)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as InventoryTokenPayload;
    if (
      parsed.scope !== 'inventory' ||
      typeof parsed.sub !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Math.floor(Date.now() / 1000) >= parsed.exp
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function revokeInventoryToken(token: string): void {
  if (token) revokedTokens.add(token);
}
