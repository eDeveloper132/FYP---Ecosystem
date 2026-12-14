import type { Response, NextFunction, RequestHandler } from 'express';
import { LeaveUser, type LeaveUserRole } from '../models/leave/User.js';
import { jwtCenter } from '../helpers/jwt-center.js';
import type { LeaveAuthRequest } from '../types/leave.types.js';

export const requireLeaveAuth: RequestHandler = async (
  req: LeaveAuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = jwtCenter.extractFromRequest(req, { bearer: true });

    if (!token) {
      res.status(401).json({ success: false, message: 'Unauthenticated' });
      return;
    }

    const payload = await jwtCenter.verifyAsync('leave', token);
    if (!payload) {
      res.status(401).json({ success: false, message: 'Unauthenticated' });
      return;
    }

    const user = await LeaveUser.findById(payload.sub);
    if (!user) {
      res.status(401).json({ success: false, message: 'Unauthenticated' });
      return;
    }

    req.leaveToken = token;
    req.leaveUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department ?? null,
      phone: user.phone ?? null,
      createdAt: user.createdAt
    };
    next();
  } catch (err) {
    next(err);
  }
};

export function requireLeaveRole(role: LeaveUserRole): RequestHandler {
  return (req: LeaveAuthRequest, res: Response, next: NextFunction) => {
    if (!req.leaveUser) {
      res.status(401).json({ success: false, message: 'Unauthenticated' });
      return;
    }
    if (req.leaveUser.role !== role) {
      res.status(403).json({
        success: false,
        message: `Unauthorized. This action requires ${role} role.`
      });
      return;
    }
    next();
  };
}
