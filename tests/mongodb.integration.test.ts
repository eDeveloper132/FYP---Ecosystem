import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../index.js';
import { jwtCenter } from '../helpers/jwt-center.js';
import { comparePassword, hashPassword } from '../helpers/password.helper.js';
import { seedDefaultUsers } from '../config/seed.js';
import { seedLeaveDefaults } from '../config/seed-leave.js';
import { seedProcurementDefaults } from '../config/seed-procurement.js';
import { seedInventoryDefaults } from '../config/seed-inventory.js';
import { RevokedTokenModel } from '../models/revoked-token.model.js';
import { UserModel } from '../models/user.model.js';
import { LeaveType } from '../models/leave/LeaveType.js';
import { InventoryAuthUser } from '../models/inventory/AuthUser.js';
import {
  getMigrationStatus,
  rollbackMigrations,
  runMigrationsUp
} from '../migrations/index.js';
import { backupDatabase, restoreDatabase } from '../scripts/db-backup.js';

const execFileAsync = promisify(execFile);
let mongod: MongoMemoryServer | null = null;
let mongoUri = '';
let server: Server;
let baseUrl = '';

async function httpJson(
  routePath: string,
  options: { method?: string; headers?: Record<string, string>; body?: unknown } = {}
): Promise<{ status: number; headers: Headers; data: unknown }> {
  const headers: Record<string, string> = { ...(options.headers || {}) };
  let body: string | undefined;
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }
  const init: RequestInit = {
    method: options.method || 'GET',
    headers,
    ...(body !== undefined ? { body } : {})
  };
  const res = await fetch(`${baseUrl}${routePath}`, init);
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return { status: res.status, headers: res.headers, data };
}

describe('Live MongoDB integration (revocation TTL, 5-module auth/CRUD, migrations, backup/restore)', () => {
  before(async () => {
    let uri = process.env.TEST_MONGO_URI?.trim();
    if (!uri) {
      mongod = await MongoMemoryServer.create({ binary: { version: '7.0.24' } });
      uri = mongod.getUri('ecosystem_integration_test');
    }
    mongoUri = uri;
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    jwtCenter.resetRevocationStore();
    jwtCenter.clearLocalRevocations();

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    jwtCenter.clearLocalRevocations();
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
    if (mongod) {
      await mongod.stop();
    }
  });

  beforeEach(() => {
    jwtCenter.clearLocalRevocations();
  });

  it('reports database: connected on GET /api/health', async () => {
    const res = await httpJson('/api/health');
    assert.equal(res.status, 200);
    const body = res.data as { status: string; database: string };
    assert.equal(body.status, 'ok');
    assert.equal(body.database, 'connected');
  });

  it('creates revoked_tokens collection with expiresAt TTL index and supports cross-instance & restart hydration', async () => {
    await RevokedTokenModel.syncIndexes();
    const indexes = await RevokedTokenModel.collection.indexes();
    const ttlIndex = indexes.find(
      (idx) => idx.key && typeof idx.key === 'object' && 'expiresAt' in idx.key
    );
    assert.ok(ttlIndex, 'Expected expiresAt TTL index on revoked_tokens');
    assert.equal(ttlIndex.expireAfterSeconds, 0);

    const token = jwtCenter.sign('medicpos', {
      sub: new mongoose.Types.ObjectId().toString(),
      username: 'revocation-user',
      role: 'ADMIN'
    });
    const decoded = jwtCenter.verify('medicpos', token);
    assert.ok(decoded);

    // Instance A revokes the token -> persisted to MongoDB
    await jwtCenter.revoke(token);
    const persisted = await RevokedTokenModel.findOne({ tokenKey: decoded.jti }).lean();
    assert.ok(persisted, 'Expected revocation record persisted in MongoDB');
    assert.equal(persisted.scope, 'medicpos');

    // Instance B has an empty in-memory cache -> verifyAsync queries MongoDB and rejects
    jwtCenter.clearLocalRevocations();
    assert.equal(await jwtCenter.verifyAsync('medicpos', token), null);

    // Server restart simulation -> hydrateRevocations reloads active revocations into memory
    jwtCenter.clearLocalRevocations();
    const hydratedCount = await jwtCenter.hydrateRevocations();
    assert.ok(hydratedCount >= 1);
    assert.equal(jwtCenter.verify('medicpos', token), null);
  });

  it('enforces MedicPOS login, Admin-only /api/jwt/status, medicine CRUD, and durable logout revocation', async () => {
    const adminPassword = 'AdminStrongPassword!2026';
    const cashierPassword = 'CashierStrongPassword!2026';

    await UserModel.create([
      {
        username: 'int_admin',
        email: 'int_admin@medicpos.test',
        fullName: 'Integration Admin',
        role: 'ADMIN',
        active: true,
        password: await hashPassword(adminPassword)
      },
      {
        username: 'int_cashier',
        email: 'int_cashier@medicpos.test',
        fullName: 'Integration Cashier',
        role: 'CASHIER',
        active: true,
        password: await hashPassword(cashierPassword)
      }
    ]);

    // Cashier login -> 403 on /api/jwt/status
    const cashierLogin = await httpJson('/api/auth/login', {
      method: 'POST',
      body: { username: 'int_cashier', password: cashierPassword }
    });
    assert.equal(cashierLogin.status, 200);
    const cashierToken = (cashierLogin.data as { token: string }).token;

    const cashierStatus = await httpJson('/api/jwt/status', {
      headers: { Authorization: `Bearer ${cashierToken}` }
    });
    assert.equal(cashierStatus.status, 403);

    // Admin login -> 200 on /api/jwt/status showing mongodb+memory store
    const adminLogin = await httpJson('/api/auth/login', {
      method: 'POST',
      body: { username: 'int_admin', password: adminPassword }
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = (adminLogin.data as { token: string }).token;

    const adminStatus = await httpJson('/api/jwt/status', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(adminStatus.status, 200);
    const statusBody = adminStatus.data as {
      jwtCenter: { revocationStore: string; distinctSigningKeys: boolean };
    };
    assert.equal(statusBody.jwtCenter.revocationStore, 'mongodb+memory');
    assert.equal(statusBody.jwtCenter.distinctSigningKeys, true);

    // Create and list medicine with Admin token
    const createMed = await httpJson('/api/pharmacist/medicines', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'Paracetamol 500mg',
        genericName: 'Acetaminophen',
        manufacturer: 'PharmaTest',
        category: 'Analgesic',
        hsnCode: '3004',
        gstPercentage: 12,
        requiresPrescription: false
      }
    });
    assert.equal(createMed.status, 201);

    const listMed = await httpJson('/api/pharmacist/medicines', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(listMed.status, 200);
    const meds = listMed.data as Array<{ name: string }>;
    assert.ok(meds.some((m) => m.name === 'Paracetamol 500mg'));

    // Logout revokes token durably in MongoDB -> rejected even after local cache reset
    const logoutRes = await httpJson('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(logoutRes.status, 200);

    jwtCenter.clearLocalRevocations();
    const afterLogout = await httpJson('/api/jwt/status', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(afterLogout.status, 401);
  });

  it('verifies DB-backed SaaSify, LeaveFlow, Procurement, and Inventory auth flows', async () => {
    // 1. SaaSify signup + profile + logout
    const saasSignup = await httpJson('/api/saasify/auth/signup', {
      method: 'POST',
      body: {
        email: 'saas.integration@example.com',
        password: 'SaasStrongPassword!2026',
        name: 'SaaS User'
      }
    });
    assert.equal(saasSignup.status, 201);
    const setCookieHeader = saasSignup.headers.get('set-cookie') || '';
    const cookiePair = setCookieHeader.split(';')[0] || '';
    assert.ok(cookiePair.includes('saasify_token='));

    const saasProfile = await httpJson('/api/profile/me', {
      headers: { Cookie: cookiePair }
    });
    assert.equal(saasProfile.status, 200);

    // 2. LeaveFlow register + me + leave types + logout
    await LeaveType.create({ name: 'Integration Annual', days_allowed: 14, description: 'Test policy' });
    const leaveReg = await httpJson('/api/leave/register', {
      method: 'POST',
      body: {
        name: 'Leave Tester',
        email: 'leave.tester@example.com',
        password: 'LeaveStrongPassword!2026',
        password_confirmation: 'LeaveStrongPassword!2026',
        department: 'Engineering'
      }
    });
    assert.equal(leaveReg.status, 201);
    const leaveToken = (leaveReg.data as { data: { token: string } }).data.token;

    const leaveMe = await httpJson('/api/leave/me', {
      headers: { Authorization: `Bearer ${leaveToken}` }
    });
    assert.equal(leaveMe.status, 200);

    const leaveLogout = await httpJson('/api/leave/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${leaveToken}` }
    });
    assert.equal(leaveLogout.status, 200);

    jwtCenter.clearLocalRevocations();
    const leaveAfterLogout = await httpJson('/api/leave/me', {
      headers: { Authorization: `Bearer ${leaveToken}` }
    });
    assert.equal(leaveAfterLogout.status, 401);

    // 3. Procurement register + auth + me
    const procReg = await httpJson('/api/procurement/register', {
      method: 'POST',
      body: {
        user: 'proc_int_user',
        company: 'Integration Corp',
        pwd: 'ProcStrongPassword!2026',
        role: 'Employee'
      }
    });
    assert.equal(procReg.status, 201);

    const procLogin = await httpJson('/api/procurement/auth', {
      method: 'POST',
      body: { user: 'proc_int_user', pwd: 'ProcStrongPassword!2026' }
    });
    assert.equal(procLogin.status, 200);
    const procToken = (procLogin.data as { accessToken: string }).accessToken;

    const procMe = await httpJson('/api/procurement/me', {
      headers: { Authorization: `Bearer ${procToken}` }
    });
    assert.equal(procMe.status, 200);

    // 4. Inventory login + profile + logout
    const invPassword = 'InventoryStrongPassword!2026';
    await InventoryAuthUser.create({
      username: 'inv_int_admin',
      email: 'inv.admin@example.com',
      password: await hashPassword(invPassword),
      first_name: 'Inv',
      last_name: 'Admin',
      phone: '0700000099',
      identification_number: 'INV-INT-001',
      user_type: 'SUPERADMIN',
      is_staff: true,
      is_superuser: true
    });

    const invLogin = await httpJson('/api/inventory/users/login', {
      method: 'POST',
      body: { username: 'inv_int_admin', password: invPassword }
    });
    assert.equal(invLogin.status, 200);
    const invToken = (invLogin.data as { token: string }).token;

    const invProfile = await httpJson('/api/inventory/users/profile', {
      headers: { Authorization: `Token ${invToken}` }
    });
    assert.equal(invProfile.status, 200);

    const invLogout = await httpJson('/api/inventory/users/logout', {
      method: 'POST',
      headers: { Authorization: `Token ${invToken}` }
    });
    assert.equal(invLogout.status, 200);

    jwtCenter.clearLocalRevocations();
    const invAfterLogout = await httpJson('/api/inventory/users/profile', {
      headers: { Authorization: `Token ${invToken}` }
    });
    assert.equal(invAfterLogout.status, 401);
  });

  it('rehearses schema migrations, checksummed EJSON backup/restore, and rollback against live MongoDB', async () => {
    const db = mongoose.connection.db;
    assert.ok(db);

    // Stage a legacy collection document
    await db.collection('legacy_leave_types').insertOne({
      name: 'Legacy Bereavement Leave',
      days_allowed: 3,
      description: 'Migrated from legacy Laravel DB'
    });

    // 1. Run migrations up
    const applied = await runMigrationsUp(mongoose.connection);
    assert.equal(applied.length, 2);

    const statusAfterUp = await getMigrationStatus(mongoose.connection);
    assert.equal(statusAfterUp.every((s) => s.status === 'applied'), true);

    const migratedDoc = await db
      .collection('leave_types')
      .findOne({ name: 'Legacy Bereavement Leave', _migratedFrom: 'legacy_leave_types' });
    assert.ok(migratedDoc, 'Expected legacy record migrated into leave_types');

    // Re-running migrations up is idempotent
    const secondRun = await runMigrationsUp(mongoose.connection);
    assert.equal(secondRun.length, 0);

    // 2. Create checksummed backup, mutate DB, and verify restore
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'ecosystem-backup-'));
    try {
      const manifest = await backupDatabase(mongoose.connection, tmpDir);
      assert.ok(manifest.collections.length >= 2);

      // Mutate leave_types by deleting the migrated doc
      await db.collection('leave_types').deleteOne({ name: 'Legacy Bereavement Leave' });
      assert.equal(
        await db.collection('leave_types').findOne({ name: 'Legacy Bereavement Leave' }),
        null
      );

      // Restore from verified snapshot
      const restored = await restoreDatabase(mongoose.connection, tmpDir, { dropExisting: true });
      assert.ok(restored.restoredCollections >= 2);
      assert.ok(
        await db.collection('leave_types').findOne({ name: 'Legacy Bereavement Leave' }),
        'Expected deleted document restored from EJSON snapshot'
      );

      // Tamper detection: corrupting a backup file fails checksum verification before mutating DB
      const targetEntry = manifest.collections[0];
      assert.ok(targetEntry);
      const tamperedPath = path.join(tmpDir, targetEntry.file);
      const originalContent = await readFile(tamperedPath, 'utf8');
      await writeFile(tamperedPath, `${originalContent} `, 'utf8');
      await assert.rejects(
        () => restoreDatabase(mongoose.connection, tmpDir, { dropExisting: true }),
        /Checksum mismatch/
      );
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }

    // 3. Roll back migration 002 -> removes migrated records cleanly
    const rolledBack = await rollbackMigrations(mongoose.connection, 1);
    assert.equal(rolledBack.length, 1);
    assert.equal(rolledBack[0]?.id, '002-normalize-legacy-collections');

    assert.equal(
      await db
        .collection('leave_types')
        .findOne({ name: 'Legacy Bereavement Leave', _migratedFrom: 'legacy_leave_types' }),
      null
    );
  });

  it('verifies seeders are no-ops by default and idempotent when explicitly opted in with a strong password', async () => {
    const db = mongoose.connection.db;
    assert.ok(db);

    const beforeUsers = await UserModel.countDocuments({ username: 'admin' });
    // Default env has SEED_DEFAULT_USERS=false -> seeders must insert nothing
    await seedDefaultUsers();
    await seedLeaveDefaults();
    await seedProcurementDefaults();
    await seedInventoryDefaults();
    assert.equal(await UserModel.countDocuments({ username: 'admin' }), beforeUsers);

    // Run opt-in dev seeding twice against the live MongoDB to verify idempotency & password hashing
    const seedPassword = 'RealIntegrationSeedPass!2026';
    const seedScript = `
      import mongoose from 'mongoose';
      import { seedDefaultUsers } from './config/seed.ts';
      import { seedLeaveDefaults } from './config/seed-leave.ts';
      import { seedProcurementDefaults } from './config/seed-procurement.ts';
      import { seedInventoryDefaults } from './config/seed-inventory.ts';
      await mongoose.connect(process.env.MONGO_URI);
      await seedDefaultUsers();
      await seedLeaveDefaults();
      await seedProcurementDefaults();
      await seedInventoryDefaults();
      await mongoose.disconnect();
    `;

    const childEnv = {
      ...process.env,
      NODE_ENV: 'development',
      MONGO_URI: mongoUri,
      SEED_DEFAULT_USERS: 'true',
      SEED_DEFAULT_PASSWORD: seedPassword
    };

    await execFileAsync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', seedScript], {
      env: childEnv
    });
    const countAfterFirst = await UserModel.countDocuments();

    await execFileAsync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', seedScript], {
      env: childEnv
    });
    const countAfterSecond = await UserModel.countDocuments();
    assert.equal(countAfterSecond, countAfterFirst, 'Seeders must be idempotent across repeated runs');

    const seededAdmin = await UserModel.findOne({ username: 'admin' }).lean();
    assert.ok(seededAdmin, 'Expected MedicPOS admin seeded when opted in');
    assert.equal(await comparePassword(seedPassword, seededAdmin.password), true);
    assert.equal(await comparePassword('password123', seededAdmin.password), false);
  });
});
