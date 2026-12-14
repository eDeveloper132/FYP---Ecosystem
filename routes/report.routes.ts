import { Router } from 'express';
import {
  getCashierSalesReport,
  getGstReport,
  getSalesReport,
  getStockReport
} from '../controllers/report.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN', 'ANALYST', 'MANAGER'));

router.get('/sales', getSalesReport);
router.get('/gst', getGstReport);
router.get('/cashier/:cashierId', getCashierSalesReport);
router.get('/stock', getStockReport);

export default router;
