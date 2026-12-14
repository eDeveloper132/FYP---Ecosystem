import type mongoose from 'mongoose';
import type { Migration } from './types.js';
import { RevokedTokenModel } from '../models/revoked-token.model.js';
import { UserModel } from '../models/user.model.js';
import { SaasifyUser } from '../models/saasify/User.js';
import { LeaveUser } from '../models/leave/User.js';
import { LeaveType } from '../models/leave/LeaveType.js';
import { ProcurementUser } from '../models/procurement/User.js';
import { InventoryAuthUser } from '../models/inventory/AuthUser.js';

export const migration001EnsureCoreIndexes: Migration = {
  id: '001-ensure-core-indexes',
  description: 'Ensure core auth, module, and revoked_tokens TTL indexes exist across unified collections',

  async up(_connection: mongoose.Connection): Promise<Record<string, unknown>> {
    await Promise.all([
      RevokedTokenModel.syncIndexes(),
      UserModel.syncIndexes(),
      SaasifyUser.syncIndexes(),
      LeaveUser.syncIndexes(),
      LeaveType.syncIndexes(),
      ProcurementUser.syncIndexes(),
      InventoryAuthUser.syncIndexes()
    ]);

    const revokedIndexes = await RevokedTokenModel.collection.indexes();
    const ttlIndex = revokedIndexes.find(
      (idx) => idx.key && typeof idx.key === 'object' && 'expiresAt' in idx.key
    );

    return {
      syncedModels: 7,
      revokedTokenTtlIndex: ttlIndex?.name ?? null,
      expireAfterSeconds: ttlIndex?.expireAfterSeconds ?? null
    };
  },

  async down(connection: mongoose.Connection): Promise<Record<string, unknown>> {
    const db = connection.db;
    if (!db) {
      return { droppedIndexes: 0 };
    }
    const exists = await db.listCollections({ name: 'revoked_tokens' }).hasNext();
    if (!exists) {
      return { droppedIndexes: 0 };
    }
    const indexes = await db.collection('revoked_tokens').indexes();
    const ttlIndex = indexes.find(
      (idx) => idx.key && typeof idx.key === 'object' && 'expiresAt' in idx.key && idx.name
    );
    if (ttlIndex?.name) {
      await db.collection('revoked_tokens').dropIndex(ttlIndex.name);
      return { droppedIndexes: 1, droppedIndexName: ttlIndex.name };
    }
    return { droppedIndexes: 0 };
  }
};
