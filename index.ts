import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import chalk from 'chalk';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { seedDefaultUsers } from './config/seed.js';
import apiRoutes from './routes/index.js';
import { notFoundHandler } from './middlewares/not-found.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';

export const app = express();

app.use(
  cors({
    origin: true,
    credentials: true
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve MedicPOS static HTML frontend
app.use(express.static('public'));

// Mount MedicPOS backend API
app.use('/api', apiRoutes);
app.use('/api', notFoundHandler);

// Global error handler
app.use(errorHandler);

async function startServer(): Promise<void> {
  const dbConnected = await connectDatabase();
  if (dbConnected && env.seedDefaultUsers) {
    await seedDefaultUsers();
  }

  app.listen(env.port, () => {
    console.log(chalk.green(`MedicPOS Server running at http://localhost:${env.port}`));
    console.log(chalk.blue(`API Health Check: http://localhost:${env.port}/api/health`));
  });
}

startServer().catch((err) => {
  console.error(chalk.red('Failed to start MedicPOS server:'), err);
  process.exit(1);
});
