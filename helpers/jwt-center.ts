import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { RevokedTokenModel } from '../models/revoked-token.model.js';
import type { UserRole as MedicposRole } from '../types/medicpos.types.js';
import type { SaasifyUserRole } from '../models/saasify/User.js';
import type { LeaveUserRole } from '../models/leave/User.js';
import type { InventoryUserType } from '../models/inventory/AuthUser.js';

export const JWT_ISSUER = 'ecosystem-jwt-center' as const;

export type JwtScope =
  | 'medicpos'
  | 'saasify'
  | 'leave'
  | 'procurement-access'
  | 'procurement-refresh'
  | 'inventory';

export interface JwtClaimsByScope {
  medicpos: {
    sub: string;
    username: string;
    role: MedicposRole;
  };
  saasify: {
    sub: string;
    role: SaasifyUserRole;
  };
  leave: {
    sub: string;
    role: LeaveUserRole;
  };
  'procurement-access': {
    UserInfo: {
      username: string;
      roles: number[];
      companyname: string;
    };
  };
  'procurement-refresh': {
    username: string;
  };
  inventory: {
    sub: string;
    username: string;
    user_type: InventoryUserType;
  };
}

export type VerifiedJwtPayload<S extends JwtScope> = JwtClaimsByScope[S] & {
  scope: S;
  iss: typeof JWT_ISSUER;
  jti: string;
  iat: number;
  exp: number;
};

interface JwtProfileConfig {
  secret: string;
  ttlSeconds: number;
  cookieName?: string;
}

export interface JwtRevocationStore {
  readonly name: string;
  revoke(tokenKey: string, expUnix: number, scope?: string): Promise<void>;
  isRevoked(tokenKey: string): Promise<boolean>;
  loadActive(nowUnix: number): Promise<Array<{ tokenKey: string; expUnix: number }>>;
}

const JWT_PROFILES: Record<JwtScope, JwtProfileConfig> = {
  medicpos: {
    secret: env.jwtSecrets.medicpos,
    ttlSeconds: env.jwtExpiresInSeconds,
    cookieName: 'auth_token'
  },
  saasify: {
    secret: env.jwtSecrets.saasify,
    ttlSeconds: env.saasifyJwtExpiresInSeconds,
    cookieName: env.saasifyCookieName
  },
  leave: {
    secret: env.jwtSecrets.leave,
    ttlSeconds: env.jwtExpiresInSeconds
  },
  'procurement-access': {
    secret: env.jwtSecrets['procurement-access'],
    ttlSeconds: env.procurementAccessTtlSeconds
  },
  'procurement-refresh': {
    secret: env.jwtSecrets['procurement-refresh'],
    ttlSeconds: env.procurementRefreshTtlSeconds,
    cookieName: 'jwt'
  },
  inventory: {
    secret: env.jwtSecrets.inventory,
    ttlSeconds: env.jwtExpiresInSeconds
  }
};

const mongoRevocationStore: JwtRevocationStore = {
  name: 'mongodb+memory',
  async revoke(tokenKey: string, expUnix: number, scope?: string): Promise<void> {
    if (mongoose.connection.readyState !== 1) return;
    await RevokedTokenModel.updateOne(
      { tokenKey },
      {
        $set: {
          tokenKey,
          ...(scope ? { scope } : {}),
          expiresAt: new Date(expUnix * 1000),
          revokedAt: new Date()
        }
      },
      { upsert: true }
    );
  },
  async isRevoked(tokenKey: string): Promise<boolean> {
    if (mongoose.connection.readyState !== 1) return false;
    const found = await RevokedTokenModel.exists({
      tokenKey,
      expiresAt: { $gt: new Date() }
    });
    return Boolean(found);
  },
  async loadActive(nowUnix: number): Promise<Array<{ tokenKey: string; expUnix: number }>> {
    if (mongoose.connection.readyState !== 1) return [];
    const rows = await RevokedTokenModel.find(
      { expiresAt: { $gt: new Date(nowUnix * 1000) } },
      { tokenKey: 1, expiresAt: 1, _id: 0 }
    ).lean();
    return rows.map((row) => ({
      tokenKey: row.tokenKey,
      expUnix: Math.floor(new Date(row.expiresAt).getTime() / 1000)
    }));
  }
};

let activeRevocationStore: JwtRevocationStore | null = mongoRevocationStore;

// Local fast-path revocation cache: key (jti or hashed raw token) -> expiration unix timestamp
const revokedRegistry = new Map<string, number>();

function pruneRevokedRegistry(): void {
  const now = Math.floor(Date.now() / 1000);
  for (const [key, exp] of revokedRegistry.entries()) {
    if (exp <= now) {
      revokedRegistry.delete(key);
    }
  }
}

function hashRawToken(token: string): string {
  return `sha256:${createHash('sha256').update(token).digest('hex')}`;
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

function decodeUnverifiedPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    return JSON.parse(base64UrlDecode(parts[1])) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function resolveRevocationKey(token: string, decoded: Record<string, unknown> | null): string {
  if (typeof decoded?.jti === 'string' && decoded.jti.trim()) {
    return decoded.jti;
  }
  return hashRawToken(token);
}

function getActiveStoreName(): string {
  if (!activeRevocationStore) return 'memory-only';
  if (activeRevocationStore === mongoRevocationStore) {
    return mongoose.connection.readyState === 1 ? 'mongodb+memory' : 'memory-only (mongodb disconnected)';
  }
  return activeRevocationStore.name;
}

export interface ExtractTokenOptions {
  bearer?: boolean;
  tokenScheme?: boolean;
  cookieName?: string;
}

/**
 * Centralized JWT Controlling Center for the entire FYP Ecosystem.
 * Handles signing, verification, strict scope & key isolation, durable revocation,
 * cookie helpers, and token extraction.
 */
export const jwtCenter = {
  setRevocationStore(store: JwtRevocationStore | null): void {
    activeRevocationStore = store;
  },

  resetRevocationStore(): void {
    activeRevocationStore = mongoRevocationStore;
  },

  clearLocalRevocations(): void {
    revokedRegistry.clear();
  },

  async hydrateRevocations(): Promise<number> {
    if (!activeRevocationStore) return 0;
    const now = Math.floor(Date.now() / 1000);
    const active = await activeRevocationStore.loadActive(now);
    for (const entry of active) {
      if (entry.expUnix > now) {
        revokedRegistry.set(entry.tokenKey, entry.expUnix);
      }
    }
    return active.length;
  },

  sign<S extends JwtScope>(scope: S, claims: JwtClaimsByScope[S]): string {
    const profile = JWT_PROFILES[scope];
    const now = Math.floor(Date.now() / 1000);

    const fullPayload: VerifiedJwtPayload<S> = {
      ...claims,
      scope,
      iss: JWT_ISSUER,
      jti: randomUUID(),
      iat: now,
      exp: now + profile.ttlSeconds
    };

    const headerPart = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payloadPart = base64UrlEncode(JSON.stringify(fullPayload));
    const signingInput = `${headerPart}.${payloadPart}`;
    const signature = base64UrlEncode(
      createHmac('sha256', profile.secret).update(signingInput).digest()
    );

    return `${signingInput}.${signature}`;
  },

  verify<S extends JwtScope>(scope: S, token: string): VerifiedJwtPayload<S> | null {
    if (!token || typeof token !== 'string') return null;

    const rawKey = hashRawToken(token);
    if (revokedRegistry.has(rawKey)) return null;

    const profile = JWT_PROFILES[scope];
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [headerPart, payloadPart, signaturePart] = parts;
    if (!headerPart || !payloadPart || !signaturePart) return null;

    const signingInput = `${headerPart}.${payloadPart}`;
    const expectedSig = base64UrlEncode(
      createHmac('sha256', profile.secret).update(signingInput).digest()
    );

    const a = Buffer.from(signaturePart);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return null;
    }

    try {
      const parsed = JSON.parse(base64UrlDecode(payloadPart)) as Partial<VerifiedJwtPayload<S>>;
      const now = Math.floor(Date.now() / 1000);

      if (
        parsed.scope !== scope ||
        parsed.iss !== JWT_ISSUER ||
        typeof parsed.exp !== 'number' ||
        parsed.exp <= now
      ) {
        return null;
      }

      if (typeof parsed.jti === 'string' && revokedRegistry.has(parsed.jti)) {
        return null;
      }

      return parsed as VerifiedJwtPayload<S>;
    } catch {
      return null;
    }
  },

  async verifyAsync<S extends JwtScope>(
    scope: S,
    token: string
  ): Promise<VerifiedJwtPayload<S> | null> {
    const payload = this.verify(scope, token);
    if (!payload) return null;

    if (activeRevocationStore) {
      const key = payload.jti || hashRawToken(token);
      const revokedInStore = await activeRevocationStore.isRevoked(key);
      if (revokedInStore) {
        revokedRegistry.set(key, payload.exp);
        return null;
      }
    }

    return payload;
  },

  async revoke(token: string | undefined | null): Promise<void> {
    if (!token) return;
    if (revokedRegistry.size > 10000) {
      pruneRevokedRegistry();
    }

    const decoded = decodeUnverifiedPayload(token);
    const fallbackExp = Math.floor(Date.now() / 1000) + env.jwtExpiresInSeconds;
    const exp = typeof decoded?.exp === 'number' ? decoded.exp : fallbackExp;
    const key = resolveRevocationKey(token, decoded);
    const scope = typeof decoded?.scope === 'string' ? decoded.scope : undefined;

    revokedRegistry.set(key, exp);

    if (activeRevocationStore) {
      await activeRevocationStore.revoke(key, exp, scope);
    }
  },

  isRevoked(token: string): boolean {
    if (!token) return false;
    const rawKey = hashRawToken(token);
    if (revokedRegistry.has(rawKey)) return true;
    const decoded = decodeUnverifiedPayload(token);
    if (typeof decoded?.jti === 'string' && revokedRegistry.has(decoded.jti)) {
      return true;
    }
    return false;
  },

  async isRevokedAsync(token: string): Promise<boolean> {
    if (!token) return false;
    if (this.isRevoked(token)) return true;
    if (!activeRevocationStore) return false;

    const decoded = decodeUnverifiedPayload(token);
    const key = resolveRevocationKey(token, decoded);
    const revokedInStore = await activeRevocationStore.isRevoked(key);
    if (revokedInStore) {
      const fallbackExp = Math.floor(Date.now() / 1000) + env.jwtExpiresInSeconds;
      const exp = typeof decoded?.exp === 'number' ? decoded.exp : fallbackExp;
      revokedRegistry.set(key, exp);
    }
    return revokedInStore;
  },

  extractFromRequest(req: Request, options: ExtractTokenOptions = { bearer: true }): string | null {
    const cookies = req.cookies as Record<string, unknown> | undefined;
    if (options.cookieName && typeof cookies?.[options.cookieName] === 'string') {
      const val = (cookies[options.cookieName] as string).trim();
      if (val) return val;
    }

    const authHeader =
      req.headers.authorization || (req.headers.Authorization as string | undefined);
    if (typeof authHeader === 'string') {
      if (options.bearer !== false && authHeader.startsWith('Bearer ')) {
        const val = authHeader.slice(7).trim();
        if (val) return val;
      }
      if (options.tokenScheme && authHeader.startsWith('Token ')) {
        const val = authHeader.slice(6).trim();
        if (val) return val;
      }
    }

    return null;
  },

  setCookie(res: Response, scope: 'medicpos' | 'saasify' | 'procurement-refresh', token: string): void {
    const profile = JWT_PROFILES[scope];
    if (!profile.cookieName) return;

    const isProd = env.isProduction;
    const sameSite: 'none' | 'lax' =
      scope === 'procurement-refresh' && isProd ? 'none' : 'lax';

    res.cookie(profile.cookieName, token, {
      httpOnly: true,
      secure: isProd,
      sameSite,
      path: '/',
      maxAge: profile.ttlSeconds * 1000
    });
  },

  clearCookie(res: Response, scope: 'medicpos' | 'saasify' | 'procurement-refresh'): void {
    const profile = JWT_PROFILES[scope];
    if (!profile.cookieName) return;

    const isProd = env.isProduction;
    const sameSite: 'none' | 'lax' =
      scope === 'procurement-refresh' && isProd ? 'none' : 'lax';

    res.clearCookie(profile.cookieName, {
      httpOnly: true,
      secure: isProd,
      sameSite,
      path: '/'
    });
  },

  getStats(): {
    issuer: string;
    revokedCount: number;
    revocationStore: string;
    distinctSigningKeys: boolean;
    scopes: Record<JwtScope, { ttlSeconds: number; cookieName: string | null }>;
  } {
    pruneRevokedRegistry();
    const scopes = {} as Record<JwtScope, { ttlSeconds: number; cookieName: string | null }>;
    const uniqueSecrets = new Set<string>();
    for (const key of Object.keys(JWT_PROFILES) as JwtScope[]) {
      uniqueSecrets.add(JWT_PROFILES[key].secret);
      scopes[key] = {
        ttlSeconds: JWT_PROFILES[key].ttlSeconds,
        cookieName: JWT_PROFILES[key].cookieName ?? null
      };
    }
    return {
      issuer: JWT_ISSUER,
      revokedCount: revokedRegistry.size,
      revocationStore: getActiveStoreName(),
      distinctSigningKeys: uniqueSecrets.size === Object.keys(JWT_PROFILES).length,
      scopes
    };
  }
};
