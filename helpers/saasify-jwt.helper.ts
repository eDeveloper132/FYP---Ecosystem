import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Response } from 'express';
import { env } from '../config/env.js';
import type { SaasifyUserRole } from '../models/saasify/User.js';
import type { SaasifyJwtPayload } from '../types/saasify.types.js';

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

export function signSaasifyJwt(userId: string, role: SaasifyUserRole): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SaasifyJwtPayload = {
    sub: userId,
    role,
    iat: now,
    exp: now + env.saasifyJwtExpiresInSeconds
  };

  const headerPart = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadPart = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${headerPart}.${payloadPart}`;
  const signature = base64UrlEncode(
    createHmac('sha256', env.jwtSecret).update(signingInput).digest()
  );

  return `${signingInput}.${signature}`;
}

export function verifySaasifyJwt(token: string): SaasifyJwtPayload | null {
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
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(payloadPart)) as Partial<SaasifyJwtPayload>;
    if (!parsed.sub || !parsed.role || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed as SaasifyJwtPayload;
  } catch {
    return null;
  }
}

export function setSaasifyAuthCookie(res: Response, token: string): void {
  const isProd = env.nodeEnv === 'production';
  res.cookie(env.saasifyCookieName, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: env.saasifyJwtExpiresInSeconds * 1000
  });
}

export function clearSaasifyAuthCookie(res: Response): void {
  res.clearCookie(env.saasifyCookieName, { path: '/' });
}
