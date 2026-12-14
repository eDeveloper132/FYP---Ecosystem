import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { env } from '../config/env.js';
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

const JWT_PROFILES: Record<JwtScope, JwtProfileConfig> = {
  medicpos: {
    secret: env.jwtSecret,
    ttlSeconds: env.jwtExpiresInSeconds,
    cookieName: 'auth_token'
  },
  saasify: {
    secret: env.jwtSecret,
    ttlSeconds: env.saasifyJwtExpiresInSeconds,
    cookieName: env.saasifyCookieName
  },
  leave: {
    secret: env.jwtSecret,
    ttlSeconds: env.jwtExpiresInSeconds
  },
  'procurement-access': {
    secret: env.procurementAccessSecret,
    ttlSeconds: env.procurementAccessTtlSeconds
  },
  'procurement-refresh': {
    secret: env.procurementRefreshSecret,
    ttlSeconds: env.procurementRefreshTtlSeconds,
    cookieName: 'jwt'
  },
  inventory: {
    secret: env.jwtSecret,
    ttlSeconds: env.jwtExpiresInSeconds
  }
};

// Centralized revocation registry: key (jti or raw token) -> expiration unix timestamp
const revokedRegistry = new Map<string, number>();

function pruneRevokedRegistry(): void {
  const now = Math.floor(Date.now() / 1000);
  for (const [key, exp] of revokedRegistry.entries()) {
    if (exp <= now) {
      revokedRegistry.delete(key);
    }
  }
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

export interface ExtractTokenOptions {
  bearer?: boolean;
  tokenScheme?: boolean;
  cookieName?: string;
}

/**
 * Centralized JWT Controlling Center for the entire FYP Ecosystem.
 * Handles signing, verification, strict scope isolation, revocation, cookie helpers, and token extraction.
 */
export const jwtCenter = {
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
    if (revokedRegistry.has(token)) return null;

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

  revoke(token: string | undefined | null): void {
    if (!token) return;
    if (revokedRegistry.size > 10000) {
      pruneRevokedRegistry();
    }

    const decoded = decodeUnverifiedPayload(token);
    const fallbackExp = Math.floor(Date.now() / 1000) + env.jwtExpiresInSeconds;
    const exp = typeof decoded?.exp === 'number' ? decoded.exp : fallbackExp;
    const key = typeof decoded?.jti === 'string' ? decoded.jti : token;
    revokedRegistry.set(key, exp);
  },

  isRevoked(token: string): boolean {
    if (!token) return false;
    if (revokedRegistry.has(token)) return true;
    const decoded = decodeUnverifiedPayload(token);
    if (typeof decoded?.jti === 'string' && revokedRegistry.has(decoded.jti)) {
      return true;
    }
    return false;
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

    const isProd = env.nodeEnv === 'production';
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

    const isProd = env.nodeEnv === 'production';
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
    scopes: Record<JwtScope, { ttlSeconds: number; cookieName: string | null }>;
  } {
    pruneRevokedRegistry();
    const scopes = {} as Record<JwtScope, { ttlSeconds: number; cookieName: string | null }>;
    for (const key of Object.keys(JWT_PROFILES) as JwtScope[]) {
      scopes[key] = {
        ttlSeconds: JWT_PROFILES[key].ttlSeconds,
        cookieName: JWT_PROFILES[key].cookieName ?? null
      };
    }
    return {
      issuer: JWT_ISSUER,
      revokedCount: revokedRegistry.size,
      scopes
    };
  }
};
