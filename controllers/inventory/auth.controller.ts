import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { InventoryAuthUser, type InventoryUserType } from '../../models/inventory/AuthUser.js';
import { InventoryBusiness } from '../../models/inventory/Business.js';
import { comparePassword, hashPassword } from '../../helpers/password.helper.js';
import { jwtCenter } from '../../helpers/jwt-center.js';
import { serializeInventoryUser } from '../../middlewares/inventory-auth.middleware.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';
import type { InventoryAuthRequest } from '../../types/inventory.types.js';

const VALID_USER_TYPES: InventoryUserType[] = ['CLIENT', 'WORKER', 'SUPERADMIN'];

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username?.trim() || !password) {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }

  const user = await InventoryAuthUser.findOne({ username: username.trim() })
    .populate('client', 'first_name last_name')
    .populate('business', 'name owner created_on updated_on');

  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  if (!(await comparePassword(password, user.password))) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  user.last_login = new Date();
  await user.save();

  const token = jwtCenter.sign('inventory', {
    sub: user._id.toString(),
    username: user.username,
    user_type: user.user_type
  });
  res.status(200).json({
    token,
    user: serializeInventoryUser(user)
  });
});

export const register = asyncHandler(async (req: InventoryAuthRequest, res: Response) => {
  const requestingUser = req.inventoryUser;
  if (!requestingUser) {
    res.status(401).json({ error: 'User not authenticated' });
    return;
  }

  if (requestingUser.user_type === 'WORKER') {
    res.status(403).json({ error: 'Workers cannot register new users.' });
    return;
  }

  const body = req.body as {
    username?: string;
    password?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
    phone?: string;
    identification_number?: string;
    user_type?: InventoryUserType;
    client?: string | null;
    business?: string | null;
  };

  let targetClientId = body.client || null;
  if (requestingUser.user_type === 'CLIENT') {
    if (body.user_type !== 'WORKER') {
      res.status(403).json({ error: 'Clients can only register workers.' });
      return;
    }
    targetClientId = requestingUser.id;
  }

  const errors: Record<string, string[]> = {};
  if (!body.username?.trim()) errors.username = ['This field is required.'];
  if (!body.password || body.password.length < 6) errors.password = ['Password must be at least 6 characters.'];
  if (!body.first_name?.trim()) errors.first_name = ['This field is required.'];
  if (!body.last_name?.trim()) errors.last_name = ['This field is required.'];
  if (!body.phone?.trim()) errors.phone = ['This field is required.'];
  if (!body.identification_number?.trim()) errors.identification_number = ['This field is required.'];
  if (!body.user_type || !VALID_USER_TYPES.includes(body.user_type)) {
    errors.user_type = ['user_type must be CLIENT, WORKER, or SUPERADMIN.'];
  }

  if (Object.keys(errors).length > 0) {
    res.status(400).json({ error: errors });
    return;
  }

  const userType = body.user_type as InventoryUserType;
  let clientObjId: mongoose.Types.ObjectId | null = null;
  let businessObjId: mongoose.Types.ObjectId | null = null;

  if (userType === 'WORKER') {
    if (!targetClientId || !mongoose.isValidObjectId(targetClientId)) {
      res.status(400).json({ error: { non_field_errors: ['Workers must be associated with a client.'] } });
      return;
    }
    if (!body.business || !mongoose.isValidObjectId(body.business)) {
      res.status(400).json({ error: { non_field_errors: ['Workers must be associated with a business.'] } });
      return;
    }

    const clientDoc = await InventoryAuthUser.findOne({ _id: targetClientId, user_type: 'CLIENT' }).lean();
    if (!clientDoc) {
      res.status(400).json({ error: { client: ['Specified client does not exist.'] } });
      return;
    }

    const bizDoc = await InventoryBusiness.findById(body.business).lean();
    if (!bizDoc) {
      res.status(400).json({ error: { business: ['Specified business does not exist.'] } });
      return;
    }

    if (bizDoc.owner.toString() !== clientDoc._id.toString()) {
      res.status(400).json({
        error: { non_field_errors: ['The business must belong to the specified client.'] }
      });
      return;
    }

    clientObjId = new mongoose.Types.ObjectId(clientDoc._id.toString());
    businessObjId = new mongoose.Types.ObjectId(bizDoc._id.toString());
  }

  const normalizedUsername = (body.username as string).trim();
  const normalizedIdNum = (body.identification_number as string).trim();

  const [dupUser, dupId] = await Promise.all([
    InventoryAuthUser.findOne({ username: normalizedUsername }).lean(),
    InventoryAuthUser.findOne({ identification_number: normalizedIdNum }).lean()
  ]);

  if (dupUser) {
    res.status(400).json({ error: { username: ['A user with that username already exists.'] } });
    return;
  }
  if (dupId) {
    res.status(400).json({
      error: { identification_number: ['A user with that identification number already exists.'] }
    });
    return;
  }

  const hashedPassword = await hashPassword(body.password as string);
  const created = await InventoryAuthUser.create({
    username: normalizedUsername,
    ...(body.email?.trim() ? { email: body.email.trim().toLowerCase() } : {}),
    password: hashedPassword,
    first_name: (body.first_name as string).trim(),
    last_name: (body.last_name as string).trim(),
    phone: (body.phone as string).trim(),
    identification_number: normalizedIdNum,
    user_type: userType,
    client: clientObjId,
    business: businessObjId,
    is_staff: userType === 'SUPERADMIN',
    is_superuser: userType === 'SUPERADMIN'
  });

  await created.populate('client', 'first_name last_name');
  await created.populate('business', 'name owner created_on updated_on');

  const token = jwtCenter.sign('inventory', {
    sub: created._id.toString(),
    username: created.username,
    user_type: created.user_type
  });
  res.status(201).json({
    message: 'User registered successfully!',
    token,
    user: serializeInventoryUser(created)
  });
});

export const profile = (req: InventoryAuthRequest, res: Response): void => {
  if (!req.inventoryUser || !req.inventoryToken) {
    res.status(401).json({ error: 'User not authenticated' });
    return;
  }

  res.status(200).json({
    user: req.inventoryUser,
    token: req.inventoryToken
  });
};

export const logout = asyncHandler(async (req: InventoryAuthRequest, res: Response) => {
  if (req.inventoryToken) {
    await jwtCenter.revoke(req.inventoryToken);
  }
  res.status(200).json({ message: 'Logged out successfully.' });
});

export const listUsers = asyncHandler(async (req: InventoryAuthRequest, res: Response) => {
  const requestingUser = req.inventoryUser;
  if (!requestingUser) {
    res.status(401).json({ error: 'User not authenticated' });
    return;
  }

  if (requestingUser.user_type === 'WORKER') {
    res.status(403).json({ error: 'Workers cannot list users.' });
    return;
  }

  const filter =
    requestingUser.user_type === 'CLIENT'
      ? { client: new mongoose.Types.ObjectId(requestingUser.id) }
      : {};

  const users = await InventoryAuthUser.find(filter)
    .populate('client', 'first_name last_name')
    .populate('business', 'name owner created_on updated_on')
    .sort({ createdAt: -1 });

  res.status(200).json(users.map((u) => serializeInventoryUser(u)));
});
