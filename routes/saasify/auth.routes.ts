import { Router } from 'express';
import {
  login,
  logout,
  me,
  oauthNotImplemented,
  signup
} from '../../controllers/saasify/auth.controller.js';
import { loginRateLimit, noCache } from '../../middlewares/saasify-security.middleware.js';

const router = Router();

router.post('/signup', noCache, signup);
router.post('/login', loginRateLimit, noCache, login);
router.post('/logout', logout);
router.get('/me', me);
router.get('/oauth/:provider/start', oauthNotImplemented);
router.get('/oauth/:provider/callback', oauthNotImplemented);

export default router;
