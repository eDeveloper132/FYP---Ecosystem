import { Router } from 'express';
import * as authCtrl from '../../controllers/leave/auth.controller.js';
import * as employeeCtrl from '../../controllers/leave/employee.controller.js';
import * as leaveTypeCtrl from '../../controllers/leave/leave-type.controller.js';
import * as leaveReqCtrl from '../../controllers/leave/leave-request.controller.js';
import * as adminCtrl from '../../controllers/leave/admin.controller.js';
import * as reportCtrl from '../../controllers/leave/report.controller.js';
import { requireLeaveAuth, requireLeaveRole } from '../../middlewares/leave-auth.middleware.js';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
  res.status(200).json({ success: true, service: 'Employee Leave Management API (Express + Mongoose)' });
});

// Public routes
router.post('/register', authCtrl.register);
router.post('/login', authCtrl.login);
router.get('/leave-types', leaveTypeCtrl.index);
router.get('/leave-types/:id', leaveTypeCtrl.show);

// Authenticated routes (Admin + Employee)
router.post('/logout', requireLeaveAuth, authCtrl.logout);
router.get('/me', requireLeaveAuth, authCtrl.me);

router.get('/employees/:id', requireLeaveAuth, employeeCtrl.show);
router.put('/employees/:id', requireLeaveAuth, employeeCtrl.update);

router.get('/leave-requests', requireLeaveAuth, leaveReqCtrl.index);
router.post('/leave-requests', requireLeaveAuth, leaveReqCtrl.store);
router.get('/leave-requests/:id', requireLeaveAuth, leaveReqCtrl.show);
router.put('/leave-requests/:id', requireLeaveAuth, leaveReqCtrl.update);
router.delete('/leave-requests/:id', requireLeaveAuth, leaveReqCtrl.destroy);

// Admin-only routes
router.get('/employees', requireLeaveAuth, requireLeaveRole('admin'), employeeCtrl.index);
router.delete('/employees/:id', requireLeaveAuth, requireLeaveRole('admin'), employeeCtrl.destroy);

router.post('/leave-types', requireLeaveAuth, requireLeaveRole('admin'), leaveTypeCtrl.store);
router.put('/leave-types/:id', requireLeaveAuth, requireLeaveRole('admin'), leaveTypeCtrl.update);
router.delete('/leave-types/:id', requireLeaveAuth, requireLeaveRole('admin'), leaveTypeCtrl.destroy);

router.get('/admin/dashboard', requireLeaveAuth, requireLeaveRole('admin'), adminCtrl.dashboard);
router.get('/admin/leave-requests/pending', requireLeaveAuth, requireLeaveRole('admin'), adminCtrl.pendingRequests);
router.get('/admin/reports/employee/:id', requireLeaveAuth, requireLeaveRole('admin'), adminCtrl.employeeLeaveHistory);
router.get('/admin/reports/monthly', requireLeaveAuth, requireLeaveRole('admin'), adminCtrl.monthlyReport);
router.post('/admin/leave-requests/:id/approve', requireLeaveAuth, requireLeaveRole('admin'), adminCtrl.approveLeaveRequest);
router.post('/admin/leave-requests/:id/reject', requireLeaveAuth, requireLeaveRole('admin'), adminCtrl.rejectLeaveRequest);

// Advanced Reports & Analytics (Admin only)
router.get('/reports/leave-balance-summary', requireLeaveAuth, requireLeaveRole('admin'), reportCtrl.leaveBalanceSummary);
router.get('/reports/department-analytics', requireLeaveAuth, requireLeaveRole('admin'), reportCtrl.departmentAnalytics);
router.get('/reports/leave-trends', requireLeaveAuth, requireLeaveRole('admin'), reportCtrl.leaveTrends);
router.get('/reports/year-comparison', requireLeaveAuth, requireLeaveRole('admin'), reportCtrl.yearComparison);
router.get('/reports/attendance-patterns', requireLeaveAuth, requireLeaveRole('admin'), reportCtrl.attendancePatterns);
router.get('/reports/export-csv', requireLeaveAuth, requireLeaveRole('admin'), reportCtrl.exportCSV);
router.get('/reports/advanced-search', requireLeaveAuth, requireLeaveRole('admin'), reportCtrl.advancedSearch);

export default router;
