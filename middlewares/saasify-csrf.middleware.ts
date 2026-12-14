import { randomBytes } from 'node:crypto';
import type { RequestHandler } from 'express';
import { env } from '../config/env.js';

const CSRF_COOKIE = 'csrf_token';

export const issueCsrfToken: RequestHandler = (_req, res) => {
  const token = randomBytes(32).toString('hex');
  const isProd = env.nodeEnv === 'production';
  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 2 * 60 * 60 * 1000
  });
  res.status(200).json({ csrfToken: token });
};

export const requireCsrf: RequestHandler = (req, res, next) => {
  const headerToken = req.get('x-csrf-token');
  const bodyToken =
    req.body && typeof req.body === 'object' && typeof (req.body as { csrfToken?: unknown }).csrfToken === 'string'
      ? (req.body as { csrfToken: string }).csrfToken
      : undefined;
  const submitted = headerToken || bodyToken;
  const cookie = typeof req.cookies?.[CSRF_COOKIE] === 'string' ? req.cookies[CSRF_COOKIE] : undefined;

  if (!submitted || !cookie || submitted !== cookie) {
    res.status(403).json({ message: 'Invalid CSRF token' });
    return;
  }
  next();
};
