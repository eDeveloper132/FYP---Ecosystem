import type mongoose from 'mongoose';

export interface Migration {
  readonly id: string;
  readonly description: string;
  up(connection: mongoose.Connection): Promise<Record<string, unknown>>;
  down(connection: mongoose.Connection): Promise<Record<string, unknown>>;
}

export interface AppliedMigrationRecord {
  id: string;
  description: string;
  appliedAt: Date;
  metadata?: Record<string, unknown>;
}
