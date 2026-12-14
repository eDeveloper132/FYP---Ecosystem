import type { Response, NextFunction } from 'express';
import { UserModel } from '../models/user.model.js';
import { verifyJwt } from '../helpers/jwt.helper.js';
import { AppError } from '../helpers/api-error.helper.js';
import type { AuthRequest, UserRole } from '../types/medicpos.types.js';

export async function authenticate(req: AuthRequest, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : typeof req.cookies?.auth_token === 'string'
          ? req.cookies.auth_token
          : null;

    if (!token) {
      next(new AppError(401, 'Authentication token is required'));
      return;
    }

    const payload = verifyJwt(token);
    if (!payload) {
      next(new AppError(401, 'Invalid or expired authentication token'));
      return;
    }

    const user = await UserModel.findById(payload.sub);
    if (!user) {
      next(new AppError(401, 'User account no longer exists'));
      return;
    }

    if (!user.active) {
      next(new AppError(403, 'User account is deactivated'));
      return;
    }

    req.user = {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      active: user.active
    };
    next();
  } catch (err) {
    next(err);
  }
}

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Authentication required'));
      return;
    }

    if (req.user.role === 'ADMIN' || allowedRoles.includes(req.user.role)) {
      next();
      return;
    }

    next(new AppError(403, `Access denied. Required role(s): ${allowedRoles.join(', ')}`));
  };
}
