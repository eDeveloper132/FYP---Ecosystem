import dotenv from 'dotenv';

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),
  mongoUri: process.env.MONGO_URI || process.env.MONGO_URL || process.env.DATABASE_URI || 'mongodb://127.0.0.1:27017/medicpos',
  jwtSecret: process.env.JWT_SECRET || 'MedicalStorePOSSecretKeyForJWTTokenGeneration2026',
  jwtExpiresInSeconds: Number(process.env.JWT_EXPIRES_IN_SECONDS || 86400), // 24 hours (MedicPOS)
  saasifyJwtExpiresInSeconds: Number(process.env.SAASIFY_JWT_EXPIRES_IN_SECONDS || 7 * 24 * 60 * 60), // 7 days
  saasifyCookieName: process.env.COOKIE_NAME || 'saasify_token',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  defaultLowStockThreshold: Number(process.env.LOW_STOCK_THRESHOLD || 10),
  seedDefaultUsers: (process.env.SEED_DEFAULT_USERS || 'true').toLowerCase() !== 'false',
  procurementAccessSecret:
    process.env.ACCESS_TOKEN_SECRET ||
    process.env.PROCUREMENT_ACCESS_SECRET ||
    'ProcurementAccessTokenSecretKey2026',
  procurementRefreshSecret:
    process.env.REFRESH_TOKEN_SECRET ||
    process.env.PROCUREMENT_REFRESH_SECRET ||
    'ProcurementRefreshTokenSecretKey2026',
  procurementAccessTtlSeconds: Number(process.env.PROCUREMENT_ACCESS_TTL_SECONDS || 600), // 10 minutes
  procurementRefreshTtlSeconds: Number(process.env.PROCUREMENT_REFRESH_TTL_SECONDS || 86400) // 1 day
} as const;
