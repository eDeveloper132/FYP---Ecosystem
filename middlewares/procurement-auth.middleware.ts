import type { NextFunction, Response } from 'express';
import { verifyProcurementAccessToken } from '../helpers/procurement-jwt.helper.js';
import type { ProcurementAuthRequest } from '../types/procurement.types.js';

export function verifyProcurementJWT(
  req: ProcurementAuthRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization || (req.headers.Authorization as string | undefined);
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Unauthorized. Bearer token required.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  const decoded = verifyProcurementAccessToken(token);
  if (!decoded) {
    res.status(403).json({ message: 'Forbidden. Invalid or expired access token.' });
    return;
  }

  req.procurementUser = decoded.UserInfo.username;
  req.procurementRoles = Array.isArray(decoded.UserInfo.roles) ? decoded.UserInfo.roles : [];
  req.procurementCompany = decoded.UserInfo.companyname;
  next();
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
