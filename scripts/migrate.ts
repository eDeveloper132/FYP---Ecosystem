import mongoose from 'mongoose';
import chalk from 'chalk';
import { env } from '../config/env.js';
import {
  getMigrationStatus,
  rollbackMigrations,
  runMigrationsUp
} from '../migrations/index.js';

async function main(): Promise<void> {
  const command = process.argv[2] || 'status';
  const stepsArgIndex = process.argv.indexOf('--steps');
  const steps =
    stepsArgIndex >= 0 && process.argv[stepsArgIndex + 1]
      ? Number(process.argv[stepsArgIndex + 1])
      : 1;

  if (!['status', 'up', 'rollback'].includes(command)) {
    console.error(chalk.red(`Unknown command "${command}". Use: status | up | rollback [--steps N]`));
    process.exit(1);
  }

  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
  try {
    if (command === 'status') {
      const entries = await getMigrationStatus(mongoose.connection);
      for (const entry of entries) {
        const badge = entry.status === 'applied' ? chalk.green('[APPLIED]') : chalk.yellow('[PENDING]');
        const ts = entry.appliedAt ? ` (${entry.appliedAt.toISOString()})` : '';
        console.log(`${badge} ${entry.id} — ${entry.description}${ts}`);
      }
    } else if (command === 'up') {
      const executed = await runMigrationsUp(mongoose.connection);
      if (executed.length === 0) {
        console.log(chalk.cyan('Database is already up to date (0 pending migrations).'));
      } else {
        for (const item of executed) {
          console.log(chalk.green(`Applied ${item.id}: ${JSON.stringify(item.metadata)}`));
        }
      }
    } else if (command === 'rollback') {
      const rolledBack = await rollbackMigrations(mongoose.connection, Number.isFinite(steps) ? steps : 1);
      if (rolledBack.length === 0) {
        console.log(chalk.yellow('No applied migrations to rollback.'));
      } else {
        for (const item of rolledBack) {
          console.log(chalk.yellow(`Rolled back ${item.id}: ${JSON.stringify(item.metadata)}`));
        }
      }
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(chalk.red('Migration failed:'), err);
  process.exit(1);
});
