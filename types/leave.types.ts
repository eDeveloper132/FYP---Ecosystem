import type { Request } from 'express';
import type { LeaveUserRole } from '../models/leave/User.js';

export interface LeaveAuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: LeaveUserRole;
  department: string | null;
  phone: string | null;
  createdAt: Date;
}

export interface LeaveJwtPayload {
  sub: string;
  role: LeaveUserRole;
  scope: 'leave';
  iat: number;
  exp: number;
}

export interface LeaveAuthRequest extends Request {
  leaveUser?: LeaveAuthenticatedUser;
  leaveToken?: string;
}
