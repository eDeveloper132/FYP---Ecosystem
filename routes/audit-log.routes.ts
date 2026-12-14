import { Router } from 'express';
import {
  deleteAllAuditLogs,
  deleteLoginLogoutLogs,
  getAllAuditLogs,
  getAuditLogsByDateRange,
  getAuditLogsByUser,
  getLoginLogoutLogs
} from '../controllers/audit-log.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/all', getAllAuditLogs);
router.delete('/all', deleteAllAuditLogs);
router.get('/login-logout', getLoginLogoutLogs);
router.delete('/login-logout', deleteLoginLogoutLogs);
router.get('/date-range', getAuditLogsByDateRange);
router.get('/user/:userId', getAuditLogsByUser);

export default router;
