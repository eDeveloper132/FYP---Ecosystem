import { Router } from 'express';
import { login as medicposLogin, logout as medicposLogout } from '../controllers/auth.controller.js';
import {
  login as saasifyLogin,
  logout as saasifyLogout,
  me as saasifyMe,
  oauthNotImplemented,
  signup as saasifySignup
} from '../controllers/saasify/auth.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { loginRateLimit, noCache } from '../middlewares/saasify-security.middleware.js';
import { env } from '../config/env.js';

const router = Router();

// SaaSify direct auth endpoints
router.post('/signup', noCache, saasifySignup);
router.get('/me', saasifyMe);
router.get('/oauth/:provider/start', oauthNotImplemented);
router.get('/oauth/:provider/callback', oauthNotImplemented);

// Unified login: dispatches to SaaSify when payload has email (without username), else MedicPOS
router.post('/login', loginRateLimit, noCache, (req, res, next) => {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
    email?: unknown;
    username?: unknown;
  };
  if (typeof body.email === 'string' && !body.username) {
    saasifyLogin(req, res, next);
    return;
  }
  medicposLogin(req, res, next);
});

// Unified logout: handles SaaSify cookie session or MedicPOS Bearer JWT session
router.post('/logout', (req, res, next) => {
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  const hasSaasifyCookie = typeof req.cookies?.[env.saasifyCookieName] === 'string';
  if (!hasBearer && hasSaasifyCookie) {
    saasifyLogout(req, res, next);
    return;
  }
  if (!hasBearer && !hasSaasifyCookie) {
    saasifyLogout(req, res, next);
    return;
  }
  authenticate(req, res, (err) => {
    if (err) {
      next(err);
      return;
    }
    medicposLogout(req, res, next);
  });
});

export default router;
