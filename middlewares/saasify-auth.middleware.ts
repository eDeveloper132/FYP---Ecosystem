import type { Response, NextFunction, RequestHandler } from 'express';
import { env } from '../config/env.js';
import { jwtCenter } from '../helpers/jwt-center.js';
import type { SaasifyUserRole } from '../models/saasify/User.js';
import type { SaasifyAuthRequest } from '../types/saasify.types.js';

export const requireSaasifyAuth: RequestHandler = async (
  req: SaasifyAuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = jwtCenter.extractFromRequest(req, {
      cookieName: env.saasifyCookieName,
      bearer: true
    });

    if (!token) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const decoded = await jwtCenter.verifyAsync('saasify', token);
    if (!decoded) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    req.saasifyUser = decoded;
    next();
  } catch (err) {
    next(err);
  }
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
