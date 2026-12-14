import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import {
  JWT_ISSUER,
  jwtCenter,
  type JwtRevocationStore,
  type JwtScope
} from '../helpers/jwt-center.js';

function createMemoryBackedDurableStore(): JwtRevocationStore & {
  records: Map<string, { expUnix: number; scope?: string }>;
} {
  const records = new Map<string, { expUnix: number; scope?: string }>();
  return {
    name: 'mock-shared-store',
    records,
    async revoke(tokenKey: string, expUnix: number, scope?: string): Promise<void> {
      records.set(tokenKey, { expUnix, ...(scope ? { scope } : {}) });
    },
    async isRevoked(tokenKey: string): Promise<boolean> {
      const entry = records.get(tokenKey);
      if (!entry) return false;
      return entry.expUnix > Math.floor(Date.now() / 1000);
    },
    async loadActive(nowUnix: number): Promise<Array<{ tokenKey: string; expUnix: number }>> {
      const result: Array<{ tokenKey: string; expUnix: number }> = [];
      for (const [tokenKey, entry] of records.entries()) {
        if (entry.expUnix > nowUnix) {
          result.push({ tokenKey, expUnix: entry.expUnix });
        }
      }
      return result;
    }
  };
}

describe('helpers/jwt-center', () => {
  beforeEach(() => {
    jwtCenter.clearLocalRevocations();
    jwtCenter.setRevocationStore(null);
  });

  afterEach(() => {
    jwtCenter.clearLocalRevocations();
    jwtCenter.resetRevocationStore();
  });

  it('signs and verifies tokens across all 6 scopes with distinct signing keys', () => {
    const tokens: Record<JwtScope, string> = {
      medicpos: jwtCenter.sign('medicpos', { sub: 'u1', username: 'alice', role: 'ADMIN' }),
      saasify: jwtCenter.sign('saasify', { sub: 'u2', role: 'user' }),
      leave: jwtCenter.sign('leave', { sub: 'u3', role: 'employee' }),
      'procurement-access': jwtCenter.sign('procurement-access', {
        UserInfo: { username: 'buyer', roles: [2001], companyname: 'Acme' }
      }),
      'procurement-refresh': jwtCenter.sign('procurement-refresh', { username: 'buyer' }),
      inventory: jwtCenter.sign('inventory', { sub: 'u4', username: 'clerk', user_type: 'WORKER' })
    };

    const scopes = Object.keys(tokens) as JwtScope[];
    for (const scope of scopes) {
      const verified = jwtCenter.verify(scope, tokens[scope]);
      assert.ok(verified, `Expected scope ${scope} to verify its own token`);
      assert.equal(verified.scope, scope);
      assert.equal(verified.iss, JWT_ISSUER);
      assert.equal(typeof verified.jti, 'string');

      // Cross-scope isolation: every other scope must reject this token
      for (const otherScope of scopes) {
        if (otherScope !== scope) {
          assert.equal(
            jwtCenter.verify(otherScope, tokens[scope]),
            null,
            `Scope ${otherScope} must reject token signed for ${scope}`
          );
        }
      }
    }

    assert.equal(jwtCenter.getStats().distinctSigningKeys, true);
  });

  it('rejects tampered tokens', () => {
    const token = jwtCenter.sign('medicpos', { sub: 'u1', username: 'alice', role: 'CASHIER' });
    const [header, payload, signature] = token.split('.');
    assert.ok(header && payload && signature);

    const modifiedPayload = Buffer.from(
      JSON.stringify({ sub: 'u1', username: 'alice', role: 'ADMIN', scope: 'medicpos', iss: JWT_ISSUER, exp: 9999999999 })
    )
      .toString('base64url');
    const tampered = `${header}.${modifiedPayload}.${signature}`;

    assert.equal(jwtCenter.verify('medicpos', tampered), null);
  });

  it('revokes tokens locally and persists across instances via shared durable store', async () => {
    const sharedStore = createMemoryBackedDurableStore();
    jwtCenter.setRevocationStore(sharedStore);

    const token = jwtCenter.sign('leave', { sub: 'emp1', role: 'employee' });
    assert.ok(await jwtCenter.verifyAsync('leave', token));

    // Instance A revokes the token
    await jwtCenter.revoke(token);
    assert.equal(jwtCenter.verify('leave', token), null);
    assert.equal(await jwtCenter.verifyAsync('leave', token), null);
    assert.equal(sharedStore.records.size, 1);

    // Simulate Instance B with empty local cache verifying the revoked token
    jwtCenter.clearLocalRevocations();
    assert.equal(await jwtCenter.isRevokedAsync(token), true);
    assert.equal(await jwtCenter.verifyAsync('leave', token), null);

    // Simulate fresh server restart hydrating active revocations from durable store
    jwtCenter.clearLocalRevocations();
    const hydrated = await jwtCenter.hydrateRevocations();
    assert.equal(hydrated, 1);
    assert.equal(jwtCenter.verify('leave', token), null);
  });

  it('extracts tokens from cookies, Bearer header, and Token scheme', () => {
    const cookieReq = {
      cookies: { auth_token: 'cookie-jwt' },
      headers: {}
    } as unknown as Request;
    assert.equal(
      jwtCenter.extractFromRequest(cookieReq, { cookieName: 'auth_token', bearer: true }),
      'cookie-jwt'
    );

    const bearerReq = {
      cookies: {},
      headers: { authorization: 'Bearer bearer-jwt' }
    } as unknown as Request;
    assert.equal(jwtCenter.extractFromRequest(bearerReq, { bearer: true }), 'bearer-jwt');

    const tokenSchemeReq = {
      cookies: {},
      headers: { authorization: 'Token drf-style-jwt' }
    } as unknown as Request;
    assert.equal(
      jwtCenter.extractFromRequest(tokenSchemeReq, { bearer: true, tokenScheme: true }),
      'drf-style-jwt'
    );
  });

  it('sets and clears HttpOnly cookies via setCookie / clearCookie', () => {
    const cookieCalls: Array<{ name: string; value?: string; options?: Record<string, unknown> }> = [];
    const mockRes = {
      cookie(name: string, value: string, options: Record<string, unknown>) {
        cookieCalls.push({ name, value, options });
      },
      clearCookie(name: string, options: Record<string, unknown>) {
        cookieCalls.push({ name, options });
      }
    } as unknown as Response;

    jwtCenter.setCookie(mockRes, 'medicpos', 'sample-token');
    jwtCenter.clearCookie(mockRes, 'medicpos');

    assert.equal(cookieCalls.length, 2);
    assert.equal(cookieCalls[0]?.name, 'auth_token');
    assert.equal(cookieCalls[0]?.options?.httpOnly, true);
    assert.equal(cookieCalls[1]?.name, 'auth_token');
    assert.equal(cookieCalls[1]?.options?.httpOnly, true);
  });
});
