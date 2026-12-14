import type { Request, Response } from 'express';
import { UserModel } from '../models/user.model.js';
import { comparePassword } from '../helpers/password.helper.js';
import { jwtCenter } from '../helpers/jwt-center.js';
import { logAudit } from '../helpers/audit.helper.js';
import { AppError, asyncHandler } from '../helpers/api-error.helper.js';
import type { AuthRequest } from '../types/medicpos.types.js';

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { username, password } = req.body as { username?: string; password?: string };

  if (!username?.trim() || !password) {
    throw new AppError(400, 'Username and password are required');
  }

  const user = await UserModel.findOne({ username: username.trim() });
  if (!user) {
    throw new AppError(401, 'Invalid username or password');
  }

  if (!user.active) {
    throw new AppError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  const valid = await comparePassword(password, user.password);
  if (!valid) {
    throw new AppError(401, 'Invalid username or password');
  }

  const token = jwtCenter.sign('medicpos', {
    sub: user._id.toString(),
    username: user.username,
    role: user.role
  });

  await logAudit({
    user: {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      active: user.active
    },
    action: 'LOGIN',
    entityType: 'USER',
    entityId: user._id.toString(),
    description: `User ${user.username} logged in`,
    req
  });

  res.status(200).json({
    token,
    userId: user._id.toString(),
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    role: user.role
  });
});

export const logout = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (req.user) {
    await logAudit({
      user: req.user,
      action: 'LOGOUT',
      entityType: 'USER',
      entityId: req.user.id,
      description: `User ${req.user.username} logged out`,
      req
    });
  }

  const token = jwtCenter.extractFromRequest(req, { bearer: true, cookieName: 'auth_token' });
  await jwtCenter.revoke(token);
  jwtCenter.clearCookie(res, 'medicpos');
  res.status(200).json({ message: 'Logged out successfully' });
});
