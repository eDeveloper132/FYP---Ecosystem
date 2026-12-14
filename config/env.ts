import dotenv from 'dotenv';

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),
  mongoUri: process.env.MONGO_URI || process.env.DATABASE_URI || 'mongodb://127.0.0.1:27017/medicpos',
  jwtSecret: process.env.JWT_SECRET || 'MedicalStorePOSSecretKeyForJWTTokenGeneration2026',
  jwtExpiresInSeconds: Number(process.env.JWT_EXPIRES_IN_SECONDS || 86400), // 24 hours
  defaultLowStockThreshold: Number(process.env.LOW_STOCK_THRESHOLD || 10),
  seedDefaultUsers: (process.env.SEED_DEFAULT_USERS || 'true').toLowerCase() !== 'false'
} as const;
