import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './auth.routes.js';
import medicineRoutes from './medicine.routes.js';
import batchRoutes from './batch.routes.js';
import billingRoutes from './billing.routes.js';
import returnRoutes from './return.routes.js';
import reportRoutes from './report.routes.js';
import userRoutes from './user.routes.js';
import auditLogRoutes from './audit-log.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'MedicPOS Backend (Express + Mongoose)',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

router.use('/auth', authRoutes);
router.use('/pharmacist/medicines', medicineRoutes);
router.use('/pharmacist/batches', batchRoutes);
router.use('/cashier/bills', billingRoutes);
router.use('/cashier/returns', returnRoutes);
router.use('/admin/reports', reportRoutes);
router.use('/admin/users', userRoutes);
router.use('/admin/audit', auditLogRoutes);

export default router;
