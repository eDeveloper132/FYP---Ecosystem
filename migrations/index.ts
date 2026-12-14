import type mongoose from 'mongoose';
import type { AppliedMigrationRecord, Migration } from './types.js';
import { migration001EnsureCoreIndexes } from './001-ensure-core-indexes.js';
import { migration002NormalizeLegacyCollections } from './002-normalize-legacy-collections.js';

export const MIGRATIONS_COLLECTION = 'schema_migrations';

export const MIGRATIONS: readonly Migration[] = [
  migration001EnsureCoreIndexes,
  migration002NormalizeLegacyCollections
];

export interface MigrationStatusEntry {
  id: string;
  description: string;
  status: 'applied' | 'pending';
  appliedAt: Date | null;
}

export async function getMigrationStatus(
  connection: mongoose.Connection
): Promise<MigrationStatusEntry[]> {
  const db = connection.db;
  if (!db) {
    throw new Error('MongoDB connection is not initialized.');
  }

  const appliedDocs = (await db
    .collection<AppliedMigrationRecord>(MIGRATIONS_COLLECTION)
    .find({})
    .sort({ appliedAt: 1 })
    .toArray());
  const appliedMap = new Map(appliedDocs.map((doc) => [doc.id, doc]));

  return MIGRATIONS.map((m) => {
    const record = appliedMap.get(m.id);
    return {
      id: m.id,
      description: m.description,
      status: record ? 'applied' : 'pending',
      appliedAt: record ? new Date(record.appliedAt) : null
    };
  });
}

export async function runMigrationsUp(
  connection: mongoose.Connection
): Promise<Array<{ id: string; metadata: Record<string, unknown> }>> {
  const db = connection.db;
  if (!db) {
    throw new Error('MongoDB connection is not initialized.');
  }

  const collection = db.collection<AppliedMigrationRecord>(MIGRATIONS_COLLECTION);
  await collection.createIndex({ id: 1 }, { unique: true });

  const appliedIds = new Set(
    (await collection.find({}, { projection: { id: 1 } }).toArray()).map((d) => d.id)
  );

  const executed: Array<{ id: string; metadata: Record<string, unknown> }> = [];
  for (const migration of MIGRATIONS) {
    if (appliedIds.has(migration.id)) continue;

    const metadata = await migration.up(connection);
    await collection.insertOne({
      id: migration.id,
      description: migration.description,
      appliedAt: new Date(),
      metadata
    });
    executed.push({ id: migration.id, metadata });
  }

  return executed;
}

export async function rollbackMigrations(
  connection: mongoose.Connection,
  steps = 1
): Promise<Array<{ id: string; metadata: Record<string, unknown> }>> {
  const db = connection.db;
  if (!db) {
    throw new Error('MongoDB connection is not initialized.');
  }

  const collection = db.collection<AppliedMigrationRecord>(MIGRATIONS_COLLECTION);
  const appliedDocs = await collection
    .find({})
    .sort({ appliedAt: -1, id: -1 })
    .limit(Math.max(1, steps))
    .toArray();

  const migrationMap = new Map(MIGRATIONS.map((m) => [m.id, m]));
  const rolledBack: Array<{ id: string; metadata: Record<string, unknown> }> = [];

  for (const record of appliedDocs) {
    const migration = migrationMap.get(record.id);
    if (!migration) {
      throw new Error(`Cannot rollback unknown migration id: ${record.id}`);
    }
    const metadata = await migration.down(connection);
    await collection.deleteOne({ id: record.id });
    rolledBack.push({ id: record.id, metadata });
  }

  return rolledBack;
}
