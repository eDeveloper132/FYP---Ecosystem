import type { Request, Response } from 'express';
import { SaasifyUser } from '../../models/saasify/User.js';
import { env } from '../../config/env.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';
import {
  clearSaasifyAuthCookie,
  setSaasifyAuthCookie,
  signSaasifyJwt,
  verifySaasifyJwt
} from '../../helpers/saasify-jwt.helper.js';
import {
  validateSaasifyLogin,
  validateSaasifySignup
} from '../../helpers/saasify-validation.helper.js';

export const signup = asyncHandler(async (req: Request, res: Response) => {
  const parsed = validateSaasifySignup(req.body);
  if (!parsed.success || !parsed.data) {
    res.status(400).json({ message: 'Invalid payload', issues: { fieldErrors: parsed.issues } });
    return;
  }

  const { email, password, name, role } = parsed.data;
  const exists = await SaasifyUser.findOne({ email });
  if (exists) {
    res.status(409).json({ message: 'Email already in use' });
    return;
  }

  const user = await SaasifyUser.create({ email, password, name, role });
  const token = signSaasifyJwt(user._id.toString(), user.role);
  setSaasifyAuthCookie(res, token);

  res.status(201).json({
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    role: user.role
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const parsed = validateSaasifyLogin(req.body);
  if (!parsed.success || !parsed.data) {
    res.status(400).json({ message: 'Invalid credentials' });
    return;
  }

  const { email, password } = parsed.data;
  const user = await SaasifyUser.findOne({ email });
  if (!user) {
    res.status(401).json({ message: 'Invalid credentials' });
    return;
  }

  const ok = await user.comparePassword(password);
  if (!ok) {
    res.status(401).json({ message: 'Invalid credentials' });
    return;
  }

  const token = signSaasifyJwt(user._id.toString(), user.role);
  setSaasifyAuthCookie(res, token);

  res.status(200).json({
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    role: user.role
  });
});

export const logout = (_req: Request, res: Response): void => {
  clearSaasifyAuthCookie(res);
  res.status(204).send();
};

export const me = (req: Request, res: Response): void => {
  const token = typeof req.cookies?.[env.saasifyCookieName] === 'string'
    ? req.cookies[env.saasifyCookieName]
    : null;

  if (!token) {
    res.status(200).json({ user: null });
    return;
  }

  const decoded = verifySaasifyJwt(token);
  if (!decoded) {
    res.status(200).json({ user: null });
    return;
  }

  res.status(200).json({ user: { id: decoded.sub, role: decoded.role } });
};

export const oauthNotImplemented = (_req: Request, res: Response): void => {
  res.status(501).json({ message: 'OAuth not implemented yet' });
};
