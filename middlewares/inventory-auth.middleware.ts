import type { NextFunction, Response } from 'express';
import { InventoryAuthUser } from '../models/inventory/AuthUser.js';
import { verifyInventoryToken } from '../helpers/inventory-jwt.helper.js';
import type {
  InventoryAuthenticatedUser,
  InventoryAuthRequest
} from '../types/inventory.types.js';

export function serializeInventoryUser(doc: {
  _id: { toString(): string };
  username: string;
  email?: string | null;
  first_name: string;
  last_name: string;
  phone: string;
  identification_number: string;
  user_type: InventoryAuthenticatedUser['user_type'];
  client?: unknown;
  business?: unknown;
  is_active: boolean;
}): InventoryAuthenticatedUser {
  let client: InventoryAuthenticatedUser['client'] = null;
  if (doc.client && typeof doc.client === 'object' && '_id' in doc.client) {
    const c = doc.client as { _id: { toString(): string }; first_name?: string; last_name?: string };
    client = {
      id: c._id.toString(),
      first_name: c.first_name || '',
      last_name: c.last_name || ''
    };
  }

  let business: InventoryAuthenticatedUser['business'] = null;
  if (doc.business && typeof doc.business === 'object' && '_id' in doc.business) {
    const b = doc.business as {
      _id: { toString(): string };
      name?: string;
      owner?: { toString(): string };
      created_on?: Date;
      updated_on?: Date;
    };
    business = {
      id: b._id.toString(),
      name: b.name || '',
      owner: b.owner ? b.owner.toString() : '',
      created_on: b.created_on || new Date(),
      updated_on: b.updated_on || new Date()
    };
  }

  return {
    id: doc._id.toString(),
    username: doc.username,
    email: doc.email ?? null,
    first_name: doc.first_name,
    last_name: doc.last_name,
    phone: doc.phone,
    identification_number: doc.identification_number,
    user_type: doc.user_type,
    client,
    business,
    is_active: doc.is_active
  };
}

export async function requireInventoryAuth(
  req: InventoryAuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || (req.headers.Authorization as string | undefined);
  let token = '';
  if (authHeader?.startsWith('Token ')) {
    token = authHeader.slice(6).trim();
  } else if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }

  if (!token) {
    res.status(401).json({ error: 'Authentication credentials were not provided.' });
    return;
  }

  const decoded = verifyInventoryToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Invalid or expired token.' });
    return;
  }

  const user = await InventoryAuthUser.findById(decoded.sub)
    .populate('client', 'first_name last_name')
    .populate('business', 'name owner created_on updated_on');

  if (!user || !user.is_active) {
    res.status(401).json({ error: 'User account not found or inactive.' });
    return;
  }

  req.inventoryToken = token;
  req.inventoryUser = serializeInventoryUser(user);
  next();
}
