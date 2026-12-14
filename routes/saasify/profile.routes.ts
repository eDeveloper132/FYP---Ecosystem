import { Router } from 'express';
import {
  changePassword,
  deleteAccount,
  getProfile,
  updateProfile
} from '../../controllers/saasify/profile.controller.js';
import { requireSaasifyAuth } from '../../middlewares/saasify-auth.middleware.js';

const router = Router();

router.get('/me', requireSaasifyAuth, getProfile);
router.put('/me', requireSaasifyAuth, updateProfile);
router.put('/me/password', requireSaasifyAuth, changePassword);
router.delete('/me', requireSaasifyAuth, deleteAccount);

export default router;
