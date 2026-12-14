import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import chalk from 'chalk';
import { env } from '../config/env.js';

export interface CollectionBackupEntry {
  name: string;
  file: string;
  count: number;
  sha256: string;
}

export interface BackupManifest {
  version: 1;
  database: string;
  createdAt: string;
  collections: CollectionBackupEntry[];
}

function sha256(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

export async function backupDatabase(
  connection: mongoose.Connection,
  outDir: string
): Promise<BackupManifest> {
  const db = connection.db;
  if (!db) {
    throw new Error('MongoDB connection is not initialized.');
  }

  await mkdir(outDir, { recursive: true });
  const EJSON = mongoose.mongo.BSON.EJSON;
  const collections = await db.listCollections().toArray();
  const entries: CollectionBackupEntry[] = [];

  for (const col of collections) {
    if (col.name.startsWith('system.')) continue;
    const docs = await db.collection(col.name).find({}).toArray();
    const serialized = EJSON.stringify(docs, { relaxed: false });
    const fileName = `${col.name}.ejson.json`;
    const filePath = path.join(outDir, fileName);
    await writeFile(filePath, serialized, 'utf8');
    entries.push({
      name: col.name,
      file: fileName,
      count: docs.length,
      sha256: sha256(serialized)
    });
  }

  const manifest: BackupManifest = {
    version: 1,
    database: db.databaseName,
    createdAt: new Date().toISOString(),
    collections: entries.sort((a, b) => a.name.localeCompare(b.name))
  };

  await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  return manifest;
}

export async function restoreDatabase(
  connection: mongoose.Connection,
  backupDir: string,
  options: { dropExisting?: boolean } = {}
): Promise<{ restoredCollections: number; restoredDocuments: number }> {
  const db = connection.db;
  if (!db) {
    throw new Error('MongoDB connection is not initialized.');
  }

  const EJSON = mongoose.mongo.BSON.EJSON;
  const manifestRaw = await readFile(path.join(backupDir, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw) as BackupManifest;

  // Verify every collection checksum before mutating the database
  const payloads: Array<{ entry: CollectionBackupEntry; docs: Record<string, unknown>[] }> = [];
  for (const entry of manifest.collections) {
    const raw = await readFile(path.join(backupDir, entry.file), 'utf8');
    const actualHash = sha256(raw);
    if (actualHash !== entry.sha256) {
      throw new Error(
        `Checksum mismatch for collection "${entry.name}" (${entry.file}): expected ${entry.sha256}, got ${actualHash}`
      );
    }
    const docs = EJSON.parse(raw) as Record<string, unknown>[];
    if (!Array.isArray(docs) || docs.length !== entry.count) {
      throw new Error(
        `Document count mismatch for collection "${entry.name}": manifest=${entry.count}, parsed=${Array.isArray(docs) ? docs.length : -1}`
      );
    }
    payloads.push({ entry, docs });
  }

  let restoredDocuments = 0;
  for (const { entry, docs } of payloads) {
    const col = db.collection(entry.name);
    if (options.dropExisting) {
      const exists = await db.listCollections({ name: entry.name }).hasNext();
      if (exists) {
        await col.drop();
      }
    }
    if (docs.length > 0) {
      await col.insertMany(docs, { ordered: true });
      restoredDocuments += docs.length;
    }

    const actualCount = await col.countDocuments();
    if (options.dropExisting && actualCount !== entry.count) {
      throw new Error(
        `Post-restore reconciliation failed for "${entry.name}": expected ${entry.count}, found ${actualCount}`
      );
    }
  }

  return {
    restoredCollections: payloads.length,
    restoredDocuments
  };
}

async function main(): Promise<void> {
  const action = process.argv[2];
  const targetDirArg = process.argv[3];
  const dropExisting = process.argv.includes('--drop');

  if (action !== 'backup' && action !== 'restore') {
    console.error(
      chalk.red('Usage: tsx scripts/db-backup.ts <backup|restore> [directory] [--drop]')
    );
    process.exit(1);
  }

  const defaultStamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = path.resolve(targetDirArg || path.join('backups', `snapshot-${defaultStamp}`));

  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
  try {
    if (action === 'backup') {
      const manifest = await backupDatabase(mongoose.connection, dir);
      const totalDocs = manifest.collections.reduce((sum, c) => sum + c.count, 0);
      console.log(
        chalk.green(
          `Backup completed: ${manifest.collections.length} collection(s), ${totalDocs} document(s) -> ${dir}`
        )
      );
    } else {
      const result = await restoreDatabase(mongoose.connection, dir, { dropExisting });
      console.log(
        chalk.green(
          `Restore completed: ${result.restoredCollections} collection(s), ${result.restoredDocuments} document(s) from ${dir}`
        )
      );
    }
  } finally {
    await mongoose.disconnect();
  }
}

const currentFilePath = path.resolve(fileURLToPath(import.meta.url));
const entryFilePath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entryFilePath === currentFilePath) {
  main().catch((err) => {
    console.error(chalk.red('Database backup/restore failed:'), err);
    process.exit(1);
  });
}
