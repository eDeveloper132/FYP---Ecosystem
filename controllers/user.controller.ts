import type { Request, Response } from 'express';
import { UserModel } from '../models/user.model.js';
import { hashPassword } from '../helpers/password.helper.js';
import { logAudit } from '../helpers/audit.helper.js';
import { AppError, asyncHandler } from '../helpers/api-error.helper.js';
import { assertValidObjectId, serializeUser } from '../helpers/formatter.helper.js';
import { USER_ROLES, type AuthRequest, type UserRole } from '../types/medicpos.types.js';

export const getAllUsers = asyncHandler(async (_req: Request, res: Response) => {
  const users = await UserModel.find().sort({ createdAt: 1 });
  res.status(200).json(users.map(serializeUser));
});

export const getUserById = asyncHandler(async (req: Request, res: Response) => {
  const userId = String(req.params.userId || '');
  assertValidObjectId(userId, 'user ID');

  const user = await UserModel.findById(userId);
  if (!user) {
    throw new AppError(404, `User not found with ID: ${userId}`);
  }

  res.status(200).json(serializeUser(user));
});

export const createUser = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { username, password, email, fullName, role } = req.body as {
    username?: string;
    password?: string;
    email?: string;
    fullName?: string;
    role?: UserRole;
  };

  if (!username?.trim() || !password || password.length < 6 || !email?.trim() || !fullName?.trim()) {
    throw new AppError(400, 'username, password (min 6 chars), email, and fullName are required');
  }

  const chosenRole: UserRole = role && USER_ROLES.includes(role) ? role : 'CASHIER';
  const hashedPassword = await hashPassword(password);

  const user = await UserModel.create({
    username: username.trim(),
    password: hashedPassword,
    email: email.trim().toLowerCase(),
    fullName: fullName.trim(),
    role: chosenRole,
    active: true
  });

  await logAudit({
    user: req.user,
    action: 'CREATE_USER',
    entityType: 'USER',
    entityId: user._id.toString(),
    description: `Created user ${user.username} (${user.role})`,
    newValue: { username: user.username, role: user.role },
    req
  });

  res.status(201).json(serializeUser(user));
});

export const changeUserPassword = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = String(req.params.userId || '');
  assertValidObjectId(userId, 'user ID');

  const { newPassword } = req.body as { newPassword?: string };
  if (!newPassword || newPassword.length < 6) {
    throw new AppError(400, 'New password must be at least 6 characters long');
  }

  const user = await UserModel.findById(userId);
  if (!user) {
    throw new AppError(404, `User not found with ID: ${userId}`);
  }

  user.password = await hashPassword(newPassword);
  await user.save();

  await logAudit({
    user: req.user,
    action: 'CHANGE_PASSWORD',
    entityType: 'USER',
    entityId: user._id.toString(),
    description: `Changed password for user ${user.username}`,
    req
  });

  res.status(200).json(serializeUser(user));
});

export const updateUserStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = String(req.params.userId || '');
  assertValidObjectId(userId, 'user ID');

  const activeParam = req.query.active;
  if (activeParam !== 'true' && activeParam !== 'false') {
    throw new AppError(400, 'active query parameter must be true or false');
  }
  const active = activeParam === 'true';

  if (req.user && req.user.id === userId && !active) {
    throw new AppError(400, 'You cannot deactivate your own administrator account');
  }

  const user = await UserModel.findById(userId);
  if (!user) {
    throw new AppError(404, `User not found with ID: ${userId}`);
  }

  const prevActive = user.active;
  user.active = active;
  await user.save();

  await logAudit({
    user: req.user,
    action: 'UPDATE_USER_STATUS',
    entityType: 'USER',
    entityId: user._id.toString(),
    description: `${active ? 'Activated' : 'Deactivated'} user ${user.username}`,
    oldValue: { active: prevActive },
    newValue: { active },
    req
  });

  res.status(200).json(serializeUser(user));
});
