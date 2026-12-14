import type { Request } from 'express';

export const USER_ROLES = [
  'ADMIN',
  'CASHIER',
  'STOCK_MONITOR',
  'STOCK_KEEPER',
  'CUSTOMER_SUPPORT',
  'ANALYST',
  'MANAGER'
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const MEDICINE_STATUSES = ['ACTIVE', 'DISCONTINUED'] as const;
export type MedicineStatus = (typeof MEDICINE_STATUSES)[number];

export const PAYMENT_MODES = ['CASH', 'UPI', 'CARD'] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const PAYMENT_STATUSES = ['PENDING', 'PARTIALLY_PAID', 'PAID', 'CANCELLED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const RETURN_TYPES = ['FULL', 'PARTIAL'] as const;
export type ReturnType = (typeof RETURN_TYPES)[number];

export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  active: boolean;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}
