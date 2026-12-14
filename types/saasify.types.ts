import type { Request } from 'express';
import type { SaasifyUserRole } from '../models/saasify/User.js';

export const SAASIFY_ROLES: readonly SaasifyUserRole[] = ['admin', 'manager', 'user'] as const;

export interface SaasifyJwtPayload {
  sub: string;
  role: SaasifyUserRole;
  iat: number;
  exp: number;
}

export interface SaasifyAuthRequest extends Request {
  saasifyUser?: SaasifyJwtPayload;
}
