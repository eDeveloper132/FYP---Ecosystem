import { fileURLToPath } from 'node:url';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import chalk from 'chalk';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { seedDefaultUsers } from './config/seed.js';
import { seedLeaveDefaults } from './config/seed-leave.js';
import { seedProcurementDefaults } from './config/seed-procurement.js';
import { seedInventoryDefaults } from './config/seed-inventory.js';
import { jwtCenter } from './helpers/jwt-center.js';
import apiRoutes from './routes/index.js';
import { securityHeaders, globalRateLimit } from './middlewares/saasify-security.middleware.js';
import { notFoundHandler } from './middlewares/not-found.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';

export const app = express();

app.set('trust proxy', 1);
app.use(securityHeaders);
app.use(globalRateLimit);
app.use(
  cors({
    origin: true,
    credentials: true
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Root health check (matches SaaSify's GET /health)
app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true });
});

// Serve static HTML frontends (MedicPOS, SaaSify, LeaveFlow)
app.use(express.static('public'));

// Mount unified ecosystem API (MedicPOS + SaaSify + Leave + Procurement + Inventory)
app.use('/api', apiRoutes);
app.use('/api', notFoundHandler);

// Global error handler
app.use(errorHandler);

export async function startServer(): Promise<void> {
  const dbConnected = await connectDatabase();
  if (dbConnected) {
    const hydrated = await jwtCenter.hydrateRevocations();
    if (hydrated > 0) {
      console.log(chalk.cyan(`Hydrated ${hydrated} active JWT revocation(s) from MongoDB`));
    }
    if (env.seedDefaultUsers && !env.isProduction) {
      await seedDefaultUsers();
      await seedLeaveDefaults();
      await seedProcurementDefaults();
      await seedInventoryDefaults();
    }
  }

  app.listen(env.port, () => {
    console.log(
      chalk.green(
        `Ecosystem Server (MedicPOS + SaaSify + Leave + Procurement + Inventory) running at http://localhost:${env.port}`
      )
    );
    console.log(chalk.blue(`API Health Check: http://localhost:${env.port}/api/health`));
  });
}

const currentFilePath = path.resolve(fileURLToPath(import.meta.url));
const entryFilePath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entryFilePath === currentFilePath) {
  startServer().catch((err) => {
    console.error(chalk.red('Failed to start server:'), err);
    process.exit(1);
  });
}
