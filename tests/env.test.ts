import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadEnv, MIN_PRODUCTION_SECRET_LENGTH, MIN_SEED_PASSWORD_LENGTH } from '../config/env.js';

function makeProdSecrets() {
  return {
    NODE_ENV: 'production',
    MEDICPOS_JWT_SECRET: 'm'.repeat(MIN_PRODUCTION_SECRET_LENGTH + 8),
    SAASIFY_JWT_SECRET: 's'.repeat(MIN_PRODUCTION_SECRET_LENGTH + 8),
    LEAVE_JWT_SECRET: 'l'.repeat(MIN_PRODUCTION_SECRET_LENGTH + 8),
    INVENTORY_JWT_SECRET: 'i'.repeat(MIN_PRODUCTION_SECRET_LENGTH + 8),
    PROCUREMENT_ACCESS_SECRET: 'a'.repeat(MIN_PRODUCTION_SECRET_LENGTH + 8),
    PROCUREMENT_REFRESH_SECRET: 'r'.repeat(MIN_PRODUCTION_SECRET_LENGTH + 8)
  };
}

describe('config/env security invariants', () => {
  it('fails fast in production when required per-scope JWT secrets are missing', () => {
    assert.throws(
      () => loadEnv({ NODE_ENV: 'production' }),
      /Missing required production JWT secret environment variable\(s\)/
    );
  });

  it('rejects shared JWT_SECRET fallback in production when per-scope secrets are missing', () => {
    assert.throws(
      () =>
        loadEnv({
          NODE_ENV: 'production',
          JWT_SECRET: 'x'.repeat(64)
        }),
      /Missing required production JWT secret environment variable\(s\)/
    );
  });

  it('rejects weak production secrets shorter than minimum length', () => {
    const envVars = makeProdSecrets();
    envVars.SAASIFY_JWT_SECRET = 'too-short-secret';
    assert.throws(() => loadEnv(envVars), /Production JWT secret\(s\) too short/);
  });

  it('rejects reused secrets across different scopes in production', () => {
    const envVars = makeProdSecrets();
    envVars.LEAVE_JWT_SECRET = envVars.MEDICPOS_JWT_SECRET;
    assert.throws(() => loadEnv(envVars), /must be distinct per security boundary/);
  });

  it('forbids SEED_DEFAULT_USERS=true in production', () => {
    const envVars = {
      ...makeProdSecrets(),
      SEED_DEFAULT_USERS: 'true',
      SEED_DEFAULT_PASSWORD: 'StrongSeedPassword2026!'
    };
    assert.throws(() => loadEnv(envVars), /SEED_DEFAULT_USERS=true is forbidden in production/);
  });

  it('loads cleanly in production when all 6 distinct secrets are provided and seeding is disabled', () => {
    const loaded = loadEnv(makeProdSecrets());
    assert.equal(loaded.isProduction, true);
    assert.equal(loaded.seedDefaultUsers, false);
    assert.equal(loaded.seedDefaultPassword, null);
    assert.equal(new Set(Object.values(loaded.jwtSecrets)).size, 6);
  });

  it('disables demo seeding by default in development and generates distinct ephemeral secrets', () => {
    const loadedA = loadEnv({ NODE_ENV: 'development' });
    const loadedB = loadEnv({ NODE_ENV: 'development' });

    assert.equal(loadedA.isProduction, false);
    assert.equal(loadedA.seedDefaultUsers, false);
    assert.equal(loadedA.seedDefaultPassword, null);
    assert.equal(new Set(Object.values(loadedA.jwtSecrets)).size, 6);
    assert.notEqual(loadedA.jwtSecrets.medicpos, loadedB.jwtSecrets.medicpos);
  });

  it('derives distinct per-scope secrets from JWT_SECRET in development', () => {
    const loaded = loadEnv({
      NODE_ENV: 'development',
      JWT_SECRET: 'local-dev-base-secret-only'
    });
    const values = Object.values(loaded.jwtSecrets);
    assert.equal(new Set(values).size, 6);
    for (const secret of values) {
      assert.notEqual(secret, 'local-dev-base-secret-only');
    }
  });

  it('requires a strong SEED_DEFAULT_PASSWORD when seeding is opted in during development', () => {
    assert.throws(
      () =>
        loadEnv({
          NODE_ENV: 'development',
          SEED_DEFAULT_USERS: 'true'
        }),
      /requires SEED_DEFAULT_PASSWORD/
    );

    assert.throws(
      () =>
        loadEnv({
          NODE_ENV: 'development',
          SEED_DEFAULT_USERS: 'true',
          SEED_DEFAULT_PASSWORD: 'short'
        }),
      new RegExp(`at least ${MIN_SEED_PASSWORD_LENGTH} characters`)
    );

    const loaded = loadEnv({
      NODE_ENV: 'development',
      SEED_DEFAULT_USERS: 'true',
      SEED_DEFAULT_PASSWORD: 'LocalDevPassword2026!'
    });
    assert.equal(loaded.seedDefaultUsers, true);
    assert.equal(loaded.seedDefaultPassword, 'LocalDevPassword2026!');
  });
});
