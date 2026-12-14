import { Router } from 'express';
import {
  getAllReturns,
  getReturnById,
  getReturnsByBillId,
  processReturn
} from '../controllers/return.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/bill/:billId', authorizeRoles('ADMIN', 'CUSTOMER_SUPPORT', 'MANAGER'), getReturnsByBillId);
router.get('/', authorizeRoles('ADMIN', 'CUSTOMER_SUPPORT', 'MANAGER'), getAllReturns);
router.post('/', authorizeRoles('ADMIN', 'CUSTOMER_SUPPORT'), processReturn);
router.get('/:id', authorizeRoles('ADMIN', 'CUSTOMER_SUPPORT', 'MANAGER'), getReturnById);

export default router;
