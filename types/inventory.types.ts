import type { Request } from 'express';
import type { InventoryUserType } from '../models/inventory/AuthUser.js';

export interface InventoryTokenPayload {
  sub: string;
  username: string;
  user_type: InventoryUserType;
  scope: 'inventory';
  iat: number;
  exp: number;
}

export interface InventoryAuthenticatedUser {
  id: string;
  username: string;
  email: string | null;
  first_name: string;
  last_name: string;
  phone: string;
  identification_number: string;
  user_type: InventoryUserType;
  client: { id: string; first_name: string; last_name: string } | null;
  business: { id: string; name: string; owner: string; created_on: Date; updated_on: Date } | null;
  is_active: boolean;
}

export interface InventoryAuthRequest extends Request {
  inventoryUser?: InventoryAuthenticatedUser | undefined;
  inventoryToken?: string | undefined;
}
