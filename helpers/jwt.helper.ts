import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import type { UserRole } from '../types/medicpos.types.js';

export interface JwtPayload {
  sub: string;
  username: string;
  role: UserRole;
  iat: number;
  exp: number;
}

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

export function signJwt(payload: { sub: string; username: string; role: UserRole }): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: JwtPayload = {
    sub: payload.sub,
    username: payload.username,
    role: payload.role,
    iat: now,
    exp: now + env.jwtExpiresInSeconds
  };

  const headerPart = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadPart = base64UrlEncode(JSON.stringify(fullPayload));
  const signingInput = `${headerPart}.${payloadPart}`;
  const signature = base64UrlEncode(
    createHmac('sha256', env.jwtSecret).update(signingInput).digest()
  );

  return `${signingInput}.${signature}`;
}

export function verifyJwt(token: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return null;

  const signingInput = `${headerPart}.${payloadPart}`;
  const expectedSig = base64UrlEncode(
    createHmac('sha256', env.jwtSecret).update(signingInput).digest()
  );

  const a = Buffer.from(signaturePart);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(payloadPart)) as Partial<JwtPayload>;
    if (!parsed.sub || !parsed.username || !parsed.role || typeof parsed.exp !== 'number') {
      return null;
    }
    const now = Math.floor(Date.now() / 1000);
    if (parsed.exp < now) {
      return null;
    }
    return parsed as JwtPayload;
  } catch {
    return null;
  }
}
