import type { Request, Response } from 'express';
import { ProcurementUser, type IProcurementRoles } from '../../models/procurement/User.js';
import { comparePassword, hashPassword } from '../../helpers/password.helper.js';
import {
  signProcurementAccessToken,
  signProcurementRefreshToken,
  verifyProcurementRefreshToken
} from '../../helpers/procurement-jwt.helper.js';
import { env } from '../../config/env.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';
import { PROCUREMENT_ROLES, type ProcurementAuthRequest } from '../../types/procurement.types.js';

const REFRESH_COOKIE_NAME = 'jwt';

function extractRoleCodes(rolesObj: IProcurementRoles | undefined): number[] {
  if (!rolesObj) return [];
  const plain =
    typeof (rolesObj as unknown as { toObject?: () => Record<string, unknown> }).toObject === 'function'
      ? (rolesObj as unknown as { toObject: () => Record<string, unknown> }).toObject()
      : (rolesObj as unknown as Record<string, unknown>);
  return Object.values(plain).filter((v): v is number => typeof v === 'number');
}

function cookieOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    secure: isProd,
    maxAge: env.procurementRefreshTtlSeconds * 1000
  };
}

export const handleRegister = asyncHandler(async (req: Request, res: Response) => {
  const { user, company, pwd, role } = req.body as {
    user?: string;
    company?: string;
    pwd?: string;
    role?: 'User' | 'Employee' | 'Supplier' | 'Company' | 'Editor';
  };

  if (!user?.trim() || !company?.trim() || !pwd) {
    res.status(400).json({ message: 'Username, company, and password are required.' });
    return;
  }

  const normalizedUser = user.trim();
  const duplicate = await ProcurementUser.findOne({ username: normalizedUser }).lean();
  if (duplicate) {
    res.status(409).json({ message: `Username '${normalizedUser}' is already taken.` });
    return;
  }

  const hashedPwd = await hashPassword(pwd);
  const roles: IProcurementRoles = { User: PROCUREMENT_ROLES.User };
  if (role && role !== 'User' && role in PROCUREMENT_ROLES) {
    roles[role] = PROCUREMENT_ROLES[role];
  }

  const created = await ProcurementUser.create({
    username: normalizedUser,
    companyname: company.trim(),
    password: hashedPwd,
    roles
  });

  res.status(201).json({
    success: `New user ${created.username} created!`,
    user: {
      id: created._id.toString(),
      username: created.username,
      companyname: created.companyname,
      roles: extractRoleCodes(created.roles)
    }
  });
});

export const handleLogin = asyncHandler(async (req: Request, res: Response) => {
  const { user, pwd } = req.body as { user?: string; pwd?: string };
  if (!user?.trim() || !pwd) {
    res.status(400).json({ message: 'Username and password are required.' });
    return;
  }

  const foundUser = await ProcurementUser.findOne({ username: user.trim() });
  if (!foundUser) {
    res.status(401).json({ message: 'Invalid username or password.' });
    return;
  }

  const match = await comparePassword(pwd, foundUser.password);
  if (!match) {
    res.status(401).json({ message: 'Invalid username or password.' });
    return;
  }

  const roles = extractRoleCodes(foundUser.roles);
  const companyname = foundUser.companyname;

  const accessToken = signProcurementAccessToken(foundUser.username, roles, companyname);
  const refreshToken = signProcurementRefreshToken(foundUser.username);

  foundUser.refreshToken = refreshToken;
  await foundUser.save();

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions());
  res.status(200).json({
    username: foundUser.username,
    roles,
    accessToken,
    companyname
  });
});

export const handleRefreshToken = asyncHandler(async (req: Request, res: Response) => {
  const cookies = req.cookies as Record<string, string> | undefined;
  const refreshToken = cookies?.[REFRESH_COOKIE_NAME];
  if (!refreshToken) {
    res.status(401).json({ message: 'Refresh token cookie is missing.' });
    return;
  }

  const foundUser = await ProcurementUser.findOne({ refreshToken });
  if (!foundUser) {
    res.status(403).json({ message: 'Forbidden. Refresh token not recognized.' });
    return;
  }

  const decoded = verifyProcurementRefreshToken(refreshToken);
  if (!decoded || foundUser.username !== decoded.username) {
    res.status(403).json({ message: 'Forbidden. Invalid or expired refresh token.' });
    return;
  }

  const roles = extractRoleCodes(foundUser.roles);
  const companyname = foundUser.companyname;
  const accessToken = signProcurementAccessToken(foundUser.username, roles, companyname);

  res.status(200).json({
    username: foundUser.username,
    roles,
    accessToken,
    companyname
  });
});

export const handleLogout = asyncHandler(async (req: Request, res: Response) => {
  const cookies = req.cookies as Record<string, string> | undefined;
  const refreshToken = cookies?.[REFRESH_COOKIE_NAME];
  const isProd = env.nodeEnv === 'production';

  if (!refreshToken) {
    res.sendStatus(204);
    return;
  }

  const foundUser = await ProcurementUser.findOne({ refreshToken });
  if (foundUser) {
    foundUser.refreshToken = '';
    await foundUser.save();
  }

  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd
  });
  res.sendStatus(204);
});

export const handleMe = (req: ProcurementAuthRequest, res: Response): void => {
  res.status(200).json({
    username: req.procurementUser,
    roles: req.procurementRoles || [],
    companyname: req.procurementCompany || ''
  });
};
