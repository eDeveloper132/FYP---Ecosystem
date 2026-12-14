import type { NextFunction, Response } from 'express';
import { jwtCenter } from '../helpers/jwt-center.js';
import type { ProcurementAuthRequest } from '../types/procurement.types.js';

export async function verifyProcurementJWT(
  req: ProcurementAuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = jwtCenter.extractFromRequest(req, { bearer: true });
    if (!token) {
      res.status(401).json({ message: 'Unauthorized. Bearer token required.' });
      return;
    }

    const decoded = await jwtCenter.verifyAsync('procurement-access', token);
    if (!decoded) {
      res.status(403).json({ message: 'Forbidden. Invalid or expired access token.' });
      return;
    }

    req.procurementUser = decoded.UserInfo.username;
    req.procurementRoles = Array.isArray(decoded.UserInfo.roles) ? decoded.UserInfo.roles : [];
    req.procurementCompany = decoded.UserInfo.companyname;
    next();
  } catch (err) {
    next(err);
  }
}

export function verifyProcurementRoles(...allowedRoles: number[]) {
  return (req: ProcurementAuthRequest, res: Response, next: NextFunction): void => {
    if (!req.procurementRoles || req.procurementRoles.length === 0) {
      res.status(401).json({ message: 'Unauthorized. No roles present on token.' });
      return;
    }

    const hasRole = req.procurementRoles.some((role) => allowedRoles.includes(role));
    if (!hasRole) {
      res.status(401).json({ message: 'Unauthorized. Insufficient procurement role permissions.' });
      return;
    }

    next();
  };
}
