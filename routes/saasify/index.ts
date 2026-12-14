import { Router } from 'express';
import saasifyAuthRoutes from './auth.routes.js';
import saasifyCsrfRoutes from './csrf.routes.js';
import saasifyProfileRoutes from './profile.routes.js';
import saasifyProtectedRoutes from './protected.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({ ok: true, service: 'SaaSify Backend' });
});

router.use('/auth', saasifyAuthRoutes);
router.use('/csrf', saasifyCsrfRoutes);
router.use('/profile', saasifyProfileRoutes);
router.use('/protected', saasifyProtectedRoutes);

export default router;
