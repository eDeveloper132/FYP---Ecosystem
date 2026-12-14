import chalk from 'chalk';
import { env } from './env.js';
import { UserModel } from '../models/user.model.js';
import { hashPassword } from '../helpers/password.helper.js';
import type { UserRole } from '../types/medicpos.types.js';

interface SeedUser {
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
}

const DEFAULT_USERS: SeedUser[] = [
  { username: 'admin', email: 'admin@medicalstore.com', fullName: 'System Administrator', role: 'ADMIN' },
  { username: 'cashier', email: 'cashier@medicalstore.com', fullName: 'Cashier User', role: 'CASHIER' },
  { username: 'stockmonitor', email: 'stockmonitor@medicalstore.com', fullName: 'Stock Monitor', role: 'STOCK_MONITOR' },
  { username: 'stockkeeper', email: 'stockkeeper@medicalstore.com', fullName: 'Stock Keeper', role: 'STOCK_KEEPER' },
  { username: 'customersupport', email: 'customersupport@medicalstore.com', fullName: 'Customer Support Team', role: 'CUSTOMER_SUPPORT' },
  { username: 'analyst', email: 'analyst@medicalstore.com', fullName: 'Data Analyst', role: 'ANALYST' },
  { username: 'manager', email: 'manager@medicalstore.com', fullName: 'Manager', role: 'MANAGER' }
];

export async function seedDefaultUsers(): Promise<void> {
  if (env.isProduction || !env.seedDefaultUsers || !env.seedDefaultPassword) {
    return;
  }

  const hashedPassword = await hashPassword(env.seedDefaultPassword);
  let createdCount = 0;

  for (const seed of DEFAULT_USERS) {
    const exists = await UserModel.findOne({ username: seed.username }).lean();
    if (!exists) {
      await UserModel.create({
        username: seed.username,
        password: hashedPassword,
        email: seed.email,
        fullName: seed.fullName,
        role: seed.role,
        active: true
      });
      createdCount += 1;
    }
  }

  if (createdCount > 0) {
    console.log(chalk.yellow(`Seeded ${createdCount} default MedicPOS user(s) using configured SEED_DEFAULT_PASSWORD`));
  }
}
