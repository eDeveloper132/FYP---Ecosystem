import chalk from 'chalk';
import { env } from './env.js';
import { LeaveType } from '../models/leave/LeaveType.js';
import { LeaveUser, type LeaveUserRole } from '../models/leave/User.js';
import { hashPassword } from '../helpers/password.helper.js';

const DEFAULT_LEAVE_TYPES = [
  {
    name: 'Annual Leave',
    days_allowed: 14,
    description: 'Annual vacation leave that employees can take for rest and recreation.'
  },
  {
    name: 'Sick Leave',
    days_allowed: 7,
    description: 'Leave for medical reasons or illness. Medical certificate may be required.'
  },
  {
    name: 'Casual Leave',
    days_allowed: 5,
    description: 'Short-term leave for personal matters or emergencies.'
  }
];

const DEFAULT_LEAVE_USERS: Array<{
  name: string;
  email: string;
  role: LeaveUserRole;
  department: string;
  phone: string;
}> = [
  { name: 'Admin User', email: 'admin@example.com', role: 'admin', department: 'Management', phone: '0771234567' },
  { name: 'Kasun Perera', email: 'kasun@example.com', role: 'employee', department: 'IT', phone: '0777654321' },
  { name: 'Nimal Silva', email: 'nimal@example.com', role: 'employee', department: 'HR', phone: '0778765432' },
  { name: 'Saman Fernando', email: 'saman@example.com', role: 'employee', department: 'Finance', phone: '0779876543' }
];

export async function seedLeaveDefaults(): Promise<void> {
  if (env.isProduction || !env.seedDefaultUsers || !env.seedDefaultPassword) {
    return;
  }

  let typesCreated = 0;
  for (const lt of DEFAULT_LEAVE_TYPES) {
    const exists = await LeaveType.findOne({ name: lt.name }).lean();
    if (!exists) {
      await LeaveType.create(lt);
      typesCreated += 1;
    }
  }

  let usersCreated = 0;
  const hashedPassword = await hashPassword(env.seedDefaultPassword);
  for (const u of DEFAULT_LEAVE_USERS) {
    const exists = await LeaveUser.findOne({ email: u.email }).lean();
    if (!exists) {
      await LeaveUser.create({
        ...u,
        password: hashedPassword
      });
      usersCreated += 1;
    }
  }

  if (typesCreated > 0 || usersCreated > 0) {
    console.log(
      chalk.yellow(
        `Seeded Leave API defaults (${typesCreated} leave type(s), ${usersCreated} user(s) using configured SEED_DEFAULT_PASSWORD)`
      )
    );
  }
}
