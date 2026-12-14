import chalk from 'chalk';
import { env } from './env.js';
import { InventoryAuthUser } from '../models/inventory/AuthUser.js';
import { InventoryBusiness } from '../models/inventory/Business.js';
import { InventoryCategory } from '../models/inventory/Category.js';
import { InventoryItem } from '../models/inventory/Item.js';
import { InventoryStock } from '../models/inventory/Stock.js';
import { InventorySupplier } from '../models/inventory/Supplier.js';
import { hashPassword } from '../helpers/password.helper.js';

export async function seedInventoryDefaults(): Promise<void> {
  if (env.isProduction || !env.seedDefaultUsers || !env.seedDefaultPassword) {
    return;
  }

  const hashedPassword = await hashPassword(env.seedDefaultPassword);
  let seededAnything = false;

  // 1. SUPERADMIN
  let superadmin = await InventoryAuthUser.findOne({ username: 'inv_superadmin' });
  if (!superadmin) {
    superadmin = await InventoryAuthUser.create({
      username: 'inv_superadmin',
      email: 'superadmin@inventory.local',
      password: hashedPassword,
      first_name: 'Super',
      last_name: 'Admin',
      phone: '0700000001',
      identification_number: 'INV-SA-0001',
      user_type: 'SUPERADMIN',
      is_staff: true,
      is_superuser: true
    });
    seededAnything = true;
  }

  // 2. CLIENT
  let client = await InventoryAuthUser.findOne({ username: 'inv_client' });
  if (!client) {
    client = await InventoryAuthUser.create({
      username: 'inv_client',
      email: 'client@inventory.local',
      password: hashedPassword,
      first_name: 'Clara',
      last_name: 'Owner',
      phone: '0700000002',
      identification_number: 'INV-CL-0001',
      user_type: 'CLIENT'
    });
    seededAnything = true;
  }

  // 3. Default Business owned by CLIENT
  let business = await InventoryBusiness.findOne({ name: 'Ecosystem Warehouse' });
  if (!business) {
    business = await InventoryBusiness.create({
      name: 'Ecosystem Warehouse',
      owner: client._id
    });
    seededAnything = true;
  }

  // 4. WORKER linked to CLIENT & Business
  const worker = await InventoryAuthUser.findOne({ username: 'inv_worker' });
  if (!worker) {
    await InventoryAuthUser.create({
      username: 'inv_worker',
      email: 'worker@inventory.local',
      password: hashedPassword,
      first_name: 'Liam',
      last_name: 'Clerk',
      phone: '0700000003',
      identification_number: 'INV-WK-0001',
      user_type: 'WORKER',
      client: client._id,
      business: business._id
    });
    seededAnything = true;
  }

  // 5. Default Categories, Suppliers, Items & Stocks
  if ((await InventoryCategory.countDocuments()) === 0) {
    const [electronics, office] = await InventoryCategory.insertMany([
      { name: 'Electronics', description: 'Computers, peripherals, and devices', business: business._id },
      { name: 'Office Supplies', description: 'Stationery, paper, and desk supplies', business: business._id }
    ]);

    if (electronics && office && (await InventoryItem.countDocuments()) === 0) {
      const [laptop, paper] = await InventoryItem.insertMany([
        {
          name: 'Barcode Scanner Pro',
          price: 129.5,
          description: 'Wireless 2D USB/Bluetooth warehouse scanner',
          category: electronics._id,
          business: business._id
        },
        {
          name: 'Thermal Label Roll (1000)',
          price: 18.0,
          description: 'Direct thermal 4x6 shipping labels',
          category: office._id,
          business: business._id
        }
      ]);

      if (laptop && paper && (await InventoryStock.countDocuments()) === 0) {
        await InventoryStock.insertMany([
          { item: laptop._id, quantity: 35, business: business._id },
          { item: paper._id, quantity: 120, business: business._id }
        ]);
      }
    }
    seededAnything = true;
  }

  if ((await InventorySupplier.countDocuments()) === 0) {
    await InventorySupplier.insertMany([
      { name: 'Global Tech Distributors', phone_number: '+1-555-0101', email: 'sales@globaltech.example' },
      { name: 'Prime Office Supply', phone_number: '+1-555-0102', email: 'orders@primeoffice.example' }
    ]);
    seededAnything = true;
  }

  if (seededAnything) {
    console.log(
      chalk.yellow(
        'Seeded Inventory API defaults (inv_superadmin, inv_client, inv_worker using configured SEED_DEFAULT_PASSWORD)'
      )
    );
  }
}
