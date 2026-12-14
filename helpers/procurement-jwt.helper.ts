import crypto from 'node:crypto';
import { env } from '../config/env.js';
import type {
  ProcurementAccessPayload,
  ProcurementRefreshPayload
} from '../types/procurement.types.js';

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

function signHs256(payload: Record<string, unknown>, secret: string): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const sig = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${data}.${sig}`;
}

function verifyHs256<T extends { exp?: number }>(token: string, secret: string): T | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  if (!header || !body || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', secret)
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
    const parsed = JSON.parse(base64UrlDecode(body)) as T;
    if (typeof parsed.exp !== 'number' || Math.floor(Date.now() / 1000) >= parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function signProcurementAccessToken(
  username: string,
  roles: number[],
  companyname: string
): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: ProcurementAccessPayload = {
    UserInfo: { username, roles, companyname },
    scope: 'procurement-access',
    iat: now,
    exp: now + env.procurementAccessTtlSeconds
  };
  return signHs256(payload as unknown as Record<string, unknown>, env.procurementAccessSecret);
}

export function verifyProcurementAccessToken(token: string): ProcurementAccessPayload | null {
  const decoded = verifyHs256<ProcurementAccessPayload>(token, env.procurementAccessSecret);
  if (!decoded || decoded.scope !== 'procurement-access' || !decoded.UserInfo?.username) {
    return null;
  }
  return decoded;
}

export function signProcurementRefreshToken(username: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: ProcurementRefreshPayload = {
    username,
    scope: 'procurement-refresh',
    iat: now,
    exp: now + env.procurementRefreshTtlSeconds
  };
  return signHs256(payload as unknown as Record<string, unknown>, env.procurementRefreshSecret);
}

export function verifyProcurementRefreshToken(token: string): ProcurementRefreshPayload | null {
  const decoded = verifyHs256<ProcurementRefreshPayload>(token, env.procurementRefreshSecret);
  if (!decoded || decoded.scope !== 'procurement-refresh' || !decoded.username) {
    return null;
  }
  return decoded;
}
