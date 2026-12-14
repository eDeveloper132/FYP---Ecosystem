import type { Response, NextFunction, RequestHandler } from 'express';
import { env } from '../config/env.js';
import { verifySaasifyJwt } from '../helpers/saasify-jwt.helper.js';
import type { SaasifyUserRole } from '../models/saasify/User.js';
import type { SaasifyAuthRequest } from '../types/saasify.types.js';

export const requireSaasifyAuth: RequestHandler = (req: SaasifyAuthRequest, res: Response, next: NextFunction) => {
  const cookieToken = typeof req.cookies?.[env.saasifyCookieName] === 'string'
    ? req.cookies[env.saasifyCookieName]
    : null;
  const bearerHeader = req.headers.authorization;
  const bearerToken = bearerHeader && bearerHeader.startsWith('Bearer ')
    ? bearerHeader.slice(7).trim()
    : null;
  const token = cookieToken || bearerToken;

  if (!token) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }

  const decoded = verifySaasifyJwt(token);
  if (!decoded) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }

  req.saasifyUser = decoded;
  next();
};

export function requireSaasifyRole(roles: SaasifyUserRole[]): RequestHandler {
  return (req: SaasifyAuthRequest, res: Response, next: NextFunction) => {
    if (!req.saasifyUser || !roles.includes(req.saasifyUser.role)) {
      res.status(403).json({ message: 'Forbidden' });
      return;
    }
    next();
  };
}
