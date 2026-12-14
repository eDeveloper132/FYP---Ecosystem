import mongoose from 'mongoose';
import chalk from 'chalk';
import { env } from './env.js';

export async function connectDatabase(): Promise<boolean> {
  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log(chalk.cyan(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`));
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(chalk.red(`MongoDB connection failed (${env.mongoUri}): ${message}`));
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
