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
import saasifyRoutes from './saasify/index.js';
import saasifyCsrfRoutes from './saasify/csrf.routes.js';
import saasifyProfileRoutes from './saasify/profile.routes.js';
import saasifyProtectedRoutes from './saasify/protected.routes.js';
import leaveRoutes from './leave/index.js';
import procurementRoutes from './procurement/index.js';
import inventoryRoutes from './inventory/index.js';
import { jwtCenter } from '../helpers/jwt-center.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    services: ['MedicPOS', 'SaaSify', 'EmployeeLeaveAPI', 'ProcurementAPI', 'InventoryAPI'],
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

// Centralized JWT Controlling Center status (admin-only operational metadata, no secrets)
router.get('/jwt/status', authenticate, authorizeRoles('ADMIN'), (_req, res) => {
  res.status(200).json({
    status: 'ok',
    jwtCenter: jwtCenter.getStats()
  });
});

// Unified / MedicPOS routes
router.use('/auth', authRoutes);
router.use('/pharmacist/medicines', medicineRoutes);
router.use('/pharmacist/batches', batchRoutes);
router.use('/cashier/bills', billingRoutes);
router.use('/cashier/returns', returnRoutes);
router.use('/admin/reports', reportRoutes);
router.use('/admin/users', userRoutes);
router.use('/admin/audit', auditLogRoutes);

// SaaSify direct routes (compatible with SaaSify frontend default paths)
router.use('/csrf', saasifyCsrfRoutes);
router.use('/profile', saasifyProfileRoutes);
router.use('/protected', saasifyProtectedRoutes);

// SaaSify namespaced routes (/api/saasify/*)
router.use('/saasify', saasifyRoutes);

// Employee Leave Management API routes (/api/leave/*)
router.use('/leave', leaveRoutes);

// Procurement System API routes (/api/procurement/*)
router.use('/procurement', procurementRoutes);

// Inventory Management System API routes (/api/inventory/* + legacy /api/v1/*)
router.use('/inventory', inventoryRoutes);
router.use('/v1', inventoryRoutes);

export default router;
