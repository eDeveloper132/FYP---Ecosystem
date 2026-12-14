import { createHmac, randomBytes } from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

export const MIN_PRODUCTION_SECRET_LENGTH = 32;
export const MIN_SEED_PASSWORD_LENGTH = 12;

export type EnvJwtScope =
  | 'medicpos'
  | 'saasify'
  | 'leave'
  | 'procurement-access'
  | 'procurement-refresh'
  | 'inventory';

export interface AppEnv {
  readonly nodeEnv: string;
  readonly isProduction: boolean;
  readonly port: number;
  readonly mongoUri: string;
  readonly jwtSecrets: Readonly<Record<EnvJwtScope, string>>;
  readonly jwtExpiresInSeconds: number;
  readonly saasifyJwtExpiresInSeconds: number;
  readonly saasifyCookieName: string;
  readonly corsOrigin: string;
  readonly defaultLowStockThreshold: number;
  readonly seedDefaultUsers: boolean;
  readonly seedDefaultPassword: string | null;
  readonly procurementAccessSecret: string;
  readonly procurementRefreshSecret: string;
  readonly procurementAccessTtlSeconds: number;
  readonly procurementRefreshTtlSeconds: number;
}

const SCOPE_ENV_VARS: Record<EnvJwtScope, readonly string[]> = {
  medicpos: ['MEDICPOS_JWT_SECRET'],
  saasify: ['SAASIFY_JWT_SECRET'],
  leave: ['LEAVE_JWT_SECRET'],
  inventory: ['INVENTORY_JWT_SECRET'],
  'procurement-access': ['PROCUREMENT_ACCESS_SECRET', 'ACCESS_TOKEN_SECRET'],
  'procurement-refresh': ['PROCUREMENT_REFRESH_SECRET', 'REFRESH_TOKEN_SECRET']
};

function readFirstNonEmpty(source: NodeJS.ProcessEnv, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const val = source[key]?.trim();
    if (val) return val;
  }
  return undefined;
}

function resolveScopeSecrets(
  source: NodeJS.ProcessEnv,
  isProduction: boolean
): Record<EnvJwtScope, string> {
  const scopes = Object.keys(SCOPE_ENV_VARS) as EnvJwtScope[];
  const secrets = {} as Record<EnvJwtScope, string>;
  const missing: string[] = [];
  const tooShort: string[] = [];

  if (isProduction) {
    for (const scope of scopes) {
      const envKeys = SCOPE_ENV_VARS[scope];
      const value = readFirstNonEmpty(source, envKeys);
      if (!value) {
        missing.push(envKeys.join(' or '));
      } else if (value.length < MIN_PRODUCTION_SECRET_LENGTH) {
        tooShort.push(`${envKeys[0]} (min ${MIN_PRODUCTION_SECRET_LENGTH} chars)`);
      } else {
        secrets[scope] = value;
      }
    }

    if (missing.length > 0) {
      throw new Error(
        `Missing required production JWT secret environment variable(s): ${missing.join(', ')}`
      );
    }

    if (tooShort.length > 0) {
      throw new Error(
        `Production JWT secret(s) too short: ${tooShort.join(', ')}`
      );
    }

    const seen = new Map<string, EnvJwtScope>();
    for (const scope of scopes) {
      const existingScope = seen.get(secrets[scope]);
      if (existingScope) {
        throw new Error(
          `Production JWT secrets must be distinct per security boundary; scopes '${existingScope}' and '${scope}' share the same secret.`
        );
      }
      seen.set(secrets[scope], scope);
    }

    return secrets;
  }

  // Non-production: prefer explicit per-scope env vars; otherwise derive scope-isolated keys
  // from JWT_SECRET or generate ephemeral CSPRNG keys (no hard-coded fallback literals).
  const devBaseSecret = source.JWT_SECRET?.trim();
  for (const scope of scopes) {
    const explicit = readFirstNonEmpty(source, SCOPE_ENV_VARS[scope]);
    if (explicit) {
      secrets[scope] = explicit;
    } else if (devBaseSecret) {
      secrets[scope] = createHmac('sha256', devBaseSecret)
        .update(`ecosystem-jwt-scope:${scope}`)
        .digest('hex');
    } else {
      secrets[scope] = randomBytes(32).toString('hex');
    }
  }

  return secrets;
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const nodeEnv = source.NODE_ENV?.trim() || 'development';
  const isProduction = nodeEnv === 'production';

  const jwtSecrets = resolveScopeSecrets(source, isProduction);

  const seedRequested = (source.SEED_DEFAULT_USERS?.trim() || 'false').toLowerCase() === 'true';
  if (isProduction && seedRequested) {
    throw new Error(
      'SEED_DEFAULT_USERS=true is forbidden in production. Disable demo seeding and provision accounts securely.'
    );
  }

  const seedDefaultPassword = source.SEED_DEFAULT_PASSWORD?.trim() || null;
  if (seedRequested) {
    if (!seedDefaultPassword || seedDefaultPassword.length < MIN_SEED_PASSWORD_LENGTH) {
      throw new Error(
        `SEED_DEFAULT_USERS=true requires SEED_DEFAULT_PASSWORD (at least ${MIN_SEED_PASSWORD_LENGTH} characters).`
      );
    }
  }

  return Object.freeze({
    nodeEnv,
    isProduction,
    port: Number(source.PORT || 3000),
    mongoUri:
      source.MONGO_URI ||
      source.MONGO_URL ||
      source.DATABASE_URI ||
      'mongodb://127.0.0.1:27017/medicpos',
    jwtSecrets: Object.freeze(jwtSecrets),
    jwtExpiresInSeconds: Number(source.JWT_EXPIRES_IN_SECONDS || 86400), // 24 hours (MedicPOS)
    saasifyJwtExpiresInSeconds: Number(source.SAASIFY_JWT_EXPIRES_IN_SECONDS || 7 * 24 * 60 * 60), // 7 days
    saasifyCookieName: source.COOKIE_NAME || 'saasify_token',
    corsOrigin: source.CORS_ORIGIN || 'http://localhost:3000',
    defaultLowStockThreshold: Number(source.LOW_STOCK_THRESHOLD || 10),
    seedDefaultUsers: !isProduction && seedRequested,
    seedDefaultPassword: !isProduction && seedRequested ? seedDefaultPassword : null,
    procurementAccessSecret: jwtSecrets['procurement-access'],
    procurementRefreshSecret: jwtSecrets['procurement-refresh'],
    procurementAccessTtlSeconds: Number(source.PROCUREMENT_ACCESS_TTL_SECONDS || 600), // 10 minutes
    procurementRefreshTtlSeconds: Number(source.PROCUREMENT_REFRESH_TTL_SECONDS || 86400) // 1 day
  });
}

export const env: AppEnv = loadEnv();
