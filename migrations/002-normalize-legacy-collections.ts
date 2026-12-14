import type mongoose from 'mongoose';
import type { Migration } from './types.js';

interface LegacyCollectionMapping {
  readonly legacyName: string;
  readonly targetName: string;
  readonly module: string;
}

/**
 * Maps legacy standalone MongoDB collection names into the unified ecosystem namespaces.
 * Only migrates documents if a legacy collection is present in the target database and
 * preserves idempotency by keying on `_legacySourceId`.
 */
export const LEGACY_COLLECTION_MAPPINGS: readonly LegacyCollectionMapping[] = [
  { legacyName: 'legacy_saasify_users', targetName: 'saasify_users', module: 'saasify' },
  { legacyName: 'legacy_procurement_users', targetName: 'procurement_users', module: 'procurement' },
  { legacyName: 'legacy_procurement_items', targetName: 'procurement_items', module: 'procurement' },
  { legacyName: 'legacy_leave_types', targetName: 'leave_types', module: 'leave' },
  { legacyName: 'legacy_inventory_suppliers', targetName: 'inventory_suppliers', module: 'inventory' }
];

export const migration002NormalizeLegacyCollections: Migration = {
  id: '002-normalize-legacy-collections',
  description: 'Idempotently migrate staged legacy collections into unified namespaced collections with rollback markers',

  async up(connection: mongoose.Connection): Promise<Record<string, unknown>> {
    const db = connection.db;
    if (!db) {
      throw new Error('MongoDB connection is not initialized.');
    }

    const existingNames = new Set(
      (await db.listCollections().toArray()).map((c) => c.name)
    );
    const report: Record<string, { migrated: number; skipped: number }> = {};

    for (const mapping of LEGACY_COLLECTION_MAPPINGS) {
      if (!existingNames.has(mapping.legacyName)) {
        report[mapping.legacyName] = { migrated: 0, skipped: 0 };
        continue;
      }

      const legacyDocs = await db.collection(mapping.legacyName).find({}).toArray();
      const targetCol = db.collection(mapping.targetName);
      let migrated = 0;
      let skipped = 0;

      for (const doc of legacyDocs) {
        const legacySourceId = String(doc._id);
        const alreadyMigrated = await targetCol.findOne({
          _migratedFrom: mapping.legacyName,
          _legacySourceId: legacySourceId
        });
        if (alreadyMigrated) {
          skipped += 1;
          continue;
        }

        const { _id: _omit, ...rest } = doc;
        await targetCol.insertOne({
          ...rest,
          _migratedFrom: mapping.legacyName,
          _legacySourceId: legacySourceId,
          _migratedAt: new Date()
        });
        migrated += 1;
      }

      report[mapping.legacyName] = { migrated, skipped };
    }

    return { report };
  },

  async down(connection: mongoose.Connection): Promise<Record<string, unknown>> {
    const db = connection.db;
    if (!db) {
      throw new Error('MongoDB connection is not initialized.');
    }

    const removed: Record<string, number> = {};
    for (const mapping of LEGACY_COLLECTION_MAPPINGS) {
      const result = await db.collection(mapping.targetName).deleteMany({
        _migratedFrom: mapping.legacyName
      });
      removed[mapping.targetName] = result.deletedCount;
    }
    return { removed };
  }
};
