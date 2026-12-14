import type { Request, Response } from 'express';
import { ProcurementUser, type IProcurementRoles } from '../../models/procurement/User.js';
import { comparePassword, hashPassword } from '../../helpers/password.helper.js';
import { jwtCenter } from '../../helpers/jwt-center.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';
import { PROCUREMENT_ROLES, type ProcurementAuthRequest } from '../../types/procurement.types.js';

function extractRoleCodes(rolesObj: IProcurementRoles | undefined): number[] {
  if (!rolesObj) return [];
  const plain =
    typeof (rolesObj as unknown as { toObject?: () => Record<string, unknown> }).toObject === 'function'
      ? (rolesObj as unknown as { toObject: () => Record<string, unknown> }).toObject()
      : (rolesObj as unknown as Record<string, unknown>);
  return Object.values(plain).filter((v): v is number => typeof v === 'number');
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

  const accessToken = jwtCenter.sign('procurement-access', {
    UserInfo: { username: foundUser.username, roles, companyname }
  });
  const refreshToken = jwtCenter.sign('procurement-refresh', {
    username: foundUser.username
  });

  foundUser.refreshToken = refreshToken;
  await foundUser.save();

  jwtCenter.setCookie(res, 'procurement-refresh', refreshToken);
  res.status(200).json({
    username: foundUser.username,
    roles,
    accessToken,
    companyname
  });
});

export const handleRefreshToken = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = jwtCenter.extractFromRequest(req, { bearer: false, cookieName: 'jwt' });
  if (!refreshToken) {
    res.status(401).json({ message: 'Refresh token cookie is missing.' });
    return;
  }

  const foundUser = await ProcurementUser.findOne({ refreshToken });
  if (!foundUser) {
    res.status(403).json({ message: 'Forbidden. Refresh token not recognized.' });
    return;
  }

  const decoded = await jwtCenter.verifyAsync('procurement-refresh', refreshToken);
  if (!decoded || foundUser.username !== decoded.username) {
    res.status(403).json({ message: 'Forbidden. Invalid or expired refresh token.' });
    return;
  }

  const roles = extractRoleCodes(foundUser.roles);
  const companyname = foundUser.companyname;
  const accessToken = jwtCenter.sign('procurement-access', {
    UserInfo: { username: foundUser.username, roles, companyname }
  });

  res.status(200).json({
    username: foundUser.username,
    roles,
    accessToken,
    companyname
  });
});

export const handleLogout = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = jwtCenter.extractFromRequest(req, { bearer: false, cookieName: 'jwt' });
  const bearerToken = jwtCenter.extractFromRequest(req, { bearer: true });
  await jwtCenter.revoke(bearerToken);

  if (!refreshToken) {
    res.sendStatus(204);
    return;
  }

  await jwtCenter.revoke(refreshToken);
  const foundUser = await ProcurementUser.findOne({ refreshToken });
  if (foundUser) {
    foundUser.refreshToken = '';
    await foundUser.save();
  }

  jwtCenter.clearCookie(res, 'procurement-refresh');
  res.sendStatus(204);
});

export const handleMe = (req: ProcurementAuthRequest, res: Response): void => {
  res.status(200).json({
    username: req.procurementUser,
    roles: req.procurementRoles || [],
    companyname: req.procurementCompany || ''
  });
};
