import { Router } from 'express';
import {
  cancelBill,
  createBill,
  downloadBillPdf,
  getAllBills,
  getBillById,
  getBillByNumber
} from '../controllers/billing.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

// Specific routes MUST precede /:id
router.get('/number/:billNumber', authorizeRoles('ADMIN', 'CASHIER', 'MANAGER', 'CUSTOMER_SUPPORT'), getBillByNumber);

router.get('/', authorizeRoles('ADMIN', 'CASHIER', 'MANAGER', 'CUSTOMER_SUPPORT'), getAllBills);
router.post('/', authorizeRoles('ADMIN', 'CASHIER'), createBill);
router.get('/:id/pdf', authorizeRoles('ADMIN', 'CASHIER', 'MANAGER', 'CUSTOMER_SUPPORT'), downloadBillPdf);
router.post('/:id/cancel', authorizeRoles('ADMIN', 'CASHIER'), cancelBill);
router.get('/:id', authorizeRoles('ADMIN', 'CASHIER', 'MANAGER', 'CUSTOMER_SUPPORT'), getBillById);

export default router;
