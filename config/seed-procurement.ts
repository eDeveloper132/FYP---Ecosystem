import chalk from 'chalk';
import { env } from './env.js';
import { ProcurementUser, type IProcurementRoles } from '../models/procurement/User.js';
import { ProcurementItem } from '../models/procurement/Item.js';
import { hashPassword } from '../helpers/password.helper.js';
import { PROCUREMENT_ROLES } from '../types/procurement.types.js';

const DEFAULT_PROCUREMENT_USERS: Array<{
  username: string;
  companyname: string;
  roles: IProcurementRoles;
}> = [
  {
    username: 'proc_admin',
    companyname: 'Ecosystem HQ',
    roles: { User: PROCUREMENT_ROLES.User, Admin: PROCUREMENT_ROLES.Admin, Editor: PROCUREMENT_ROLES.Editor }
  },
  {
    username: 'proc_supplier',
    companyname: 'Apex Supply Co',
    roles: { User: PROCUREMENT_ROLES.User, Supplier: PROCUREMENT_ROLES.Supplier }
  },
  {
    username: 'proc_company',
    companyname: 'Nova Enterprises',
    roles: { User: PROCUREMENT_ROLES.User, Company: PROCUREMENT_ROLES.Company }
  },
  {
    username: 'proc_employee',
    companyname: 'Nova Enterprises',
    roles: { User: PROCUREMENT_ROLES.User, Employee: PROCUREMENT_ROLES.Employee }
  }
];

const DEFAULT_PROCUREMENT_ITEMS = [
  { itemName: 'ThinkPad X1 Carbon Laptop', supplierName: 'Apex Supply Co', price: 1450 },
  { itemName: 'Ergonomic Mesh Office Chair', supplierName: 'Apex Supply Co', price: 320 },
  { itemName: '27-inch 4K IPS Monitor', supplierName: 'Apex Supply Co', price: 410 }
];

export async function seedProcurementDefaults(): Promise<void> {
  if (env.isProduction || !env.seedDefaultUsers || !env.seedDefaultPassword) {
    return;
  }

  let usersCreated = 0;
  const hashedPassword = await hashPassword(env.seedDefaultPassword);

  for (const u of DEFAULT_PROCUREMENT_USERS) {
    const exists = await ProcurementUser.findOne({ username: u.username }).lean();
    if (!exists) {
      await ProcurementUser.create({
        username: u.username,
        companyname: u.companyname,
        roles: u.roles,
        password: hashedPassword
      });
      usersCreated += 1;
    }
  }

  let itemsCreated = 0;
  const itemCount = await ProcurementItem.countDocuments();
  if (itemCount === 0) {
    await ProcurementItem.insertMany(DEFAULT_PROCUREMENT_ITEMS);
    itemsCreated = DEFAULT_PROCUREMENT_ITEMS.length;
  }

  if (usersCreated > 0 || itemsCreated > 0) {
    console.log(
      chalk.yellow(
        `Seeded Procurement defaults (${usersCreated} user(s), ${itemsCreated} item(s) using configured SEED_DEFAULT_PASSWORD)`
      )
    );
  }
}
