import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { jwtCenter } from '../helpers/jwt-center.js';
import { injectRequest } from './helpers/http-test-client.js';

describe('HTTP routes & security controls', () => {
  it('GET /health returns minimal liveness response', async () => {
    const res = await injectRequest('/health');
    assert.equal(res.status, 200);
    const body = res.json() as { ok?: boolean };
    assert.deepEqual(body, { ok: true });
  });

  it('GET /api/health returns service status without exposing internal JWT telemetry', async () => {
    const res = await injectRequest('/api/health');
    assert.equal(res.status, 200);
    const body = res.json() as Record<string, unknown>;
    assert.equal(body.status, 'ok');
    assert.equal(Array.isArray(body.services), true);
    assert.equal('jwtCenter' in body, false);
  });

  it('GET /api/jwt/status rejects unauthenticated and wrong-scope requests with 401', async () => {
    const unauthRes = await injectRequest('/api/jwt/status');
    assert.equal(unauthRes.status, 401);

    // A valid token from another scope (e.g. leave) must also be rejected
    const wrongScopeToken = jwtCenter.sign('leave', { sub: 'user-1', role: 'admin' });
    const wrongScopeRes = await injectRequest('/api/jwt/status', {
      headers: { Authorization: `Bearer ${wrongScopeToken}` }
    });
    assert.equal(wrongScopeRes.status, 401);
  });

  it('rejects unauthenticated access to protected endpoints across all modules', async () => {
    const protectedEndpoints = [
      '/api/profile/me',
      '/api/protected/user',
      '/api/protected/admin',
      '/api/leave/me',
      '/api/procurement/me',
      '/api/inventory/users/profile',
      '/api/admin/users'
    ];

    for (const path of protectedEndpoints) {
      const res = await injectRequest(path);
      assert.equal(res.status, 401, `Expected 401 for unauthenticated GET ${path}, got ${res.status}`);
    }
  });

  it('enforces scope, RBAC, and revocation on SaaSify protected endpoints', async () => {
    const userToken = jwtCenter.sign('saasify', { sub: 'saas-u1', role: 'user' });
    const adminToken = jwtCenter.sign('saasify', { sub: 'saas-a1', role: 'admin' });

    const okUser = await injectRequest('/api/protected/user', {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(okUser.status, 200);

    const forbiddenAdmin = await injectRequest('/api/protected/admin', {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(forbiddenAdmin.status, 403);

    const okAdmin = await injectRequest('/api/protected/admin', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(okAdmin.status, 200);

    // Revoking the token immediately blocks subsequent access
    await jwtCenter.revoke(userToken);
    const revokedUser = await injectRequest('/api/protected/user', {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(revokedUser.status, 401);
    jwtCenter.clearLocalRevocations();
  });

  it('returns 404 JSON for unknown /api routes', async () => {
    const res = await injectRequest('/api/does-not-exist');
    assert.equal(res.status, 404);
    const body = res.json() as Record<string, unknown>;
    assert.equal(typeof body.message, 'string');
  });
});
