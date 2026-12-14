import { Router } from 'express';
import {
  adminAccess,
  managerAccess,
  userAccess
} from '../../controllers/saasify/protected.controller.js';
import {
  requireSaasifyAuth,
  requireSaasifyRole
} from '../../middlewares/saasify-auth.middleware.js';

const router = Router();

router.get('/user', requireSaasifyAuth, userAccess);
router.get('/admin', requireSaasifyAuth, requireSaasifyRole(['admin']), adminAccess);
router.get('/manager', requireSaasifyAuth, requireSaasifyRole(['admin', 'manager']), managerAccess);

export default router;
