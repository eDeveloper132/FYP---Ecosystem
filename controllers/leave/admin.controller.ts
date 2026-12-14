import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { LeaveRequest } from '../../models/leave/LeaveRequest.js';
import { LeaveType } from '../../models/leave/LeaveType.js';
import { LeaveUser } from '../../models/leave/User.js';
import { formatMonthYear } from '../../helpers/leave-date.helper.js';
import { notifyEmployeeLeaveApproved, notifyEmployeeLeaveRejected } from '../../helpers/leave-mail.helper.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';
import type { LeaveAuthRequest } from '../../types/leave.types.js';

export const dashboard = asyncHandler(async (_req: Request, res: Response) => {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  const [
    totalEmployees,
    totalLeaveRequests,
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    monthlyRequests,
    monthlyApproved,
    recentRequests
  ] = await Promise.all([
    LeaveUser.countDocuments({ role: 'employee' }),
    LeaveRequest.countDocuments(),
    LeaveRequest.countDocuments({ status: 'pending' }),
    LeaveRequest.countDocuments({ status: 'approved' }),
    LeaveRequest.countDocuments({ status: 'rejected' }),
    LeaveRequest.countDocuments({ createdAt: { $gte: monthStart, $lte: monthEnd } }),
    LeaveRequest.countDocuments({ status: 'approved', createdAt: { $gte: monthStart, $lte: monthEnd } }),
    LeaveRequest.find()
      .populate('user_id', 'name email department')
      .populate('leave_type_id', 'name')
      .sort({ createdAt: -1 })
      .limit(10)
  ]);

  res.status(200).json({
    success: true,
    data: {
      summary: {
        total_employees: totalEmployees,
        total_leave_requests: totalLeaveRequests,
        pending_requests: pendingRequests,
        approved_requests: approvedRequests,
        rejected_requests: rejectedRequests
      },
      current_month: {
        total_requests: monthlyRequests,
        approved_requests: monthlyApproved,
        month: formatMonthYear(year, month)
      },
      recent_requests: recentRequests
    }
  });
});

export const pendingRequests = asyncHandler(async (_req: Request, res: Response) => {
  const pending = await LeaveRequest.find({ status: 'pending' })
    .populate('user_id', 'name email department')
    .populate('leave_type_id', 'name days_allowed')
    .sort({ createdAt: 1 });

  res.status(200).json({
    success: true,
    message: 'Pending leave requests retrieved successfully',
    data: {
      pending_requests: pending,
      total: pending.length
    }
  });
});

export const approveLeaveRequest = asyncHandler(async (req: LeaveAuthRequest, res: Response) => {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ success: false, message: 'Leave request not found' });
    return;
  }

  const leaveRequest = await LeaveRequest.findById(id);
  if (!leaveRequest) {
    res.status(404).json({ success: false, message: 'Leave request not found' });
    return;
  }

  if (leaveRequest.status !== 'pending') {
    res.status(403).json({
      success: false,
      message: `Cannot approve. Leave request is already ${leaveRequest.status}.`
    });
    return;
  }

  leaveRequest.status = 'approved';
  leaveRequest.approved_by = req.leaveUser ? new mongoose.Types.ObjectId(req.leaveUser.id) : null;
  leaveRequest.approved_at = new Date();
  await leaveRequest.save();

  await leaveRequest.populate('user_id', 'name email department');
  await leaveRequest.populate('leave_type_id', 'name days_allowed');
  await leaveRequest.populate('approved_by', 'name email');

  const emp = leaveRequest.user_id as unknown as { name?: string; email?: string };
  const lt = leaveRequest.leave_type_id as unknown as { name?: string };
  const approver = leaveRequest.approved_by as unknown as { name?: string };
  if (emp?.email) {
    await notifyEmployeeLeaveApproved({
      employeeName: emp.name || 'Employee',
      employeeEmail: emp.email,
      leaveTypeName: lt?.name || 'Leave',
      startDate: leaveRequest.start_date,
      endDate: leaveRequest.end_date,
      totalDays: leaveRequest.total_days,
      approverName: approver?.name || req.leaveUser?.name || 'Admin',
      approvedAt: leaveRequest.approved_at || new Date()
    });
  }

  res.status(200).json({
    success: true,
    message: 'Leave request approved successfully',
    data: { leave_request: leaveRequest }
  });
});

export const rejectLeaveRequest = asyncHandler(async (req: LeaveAuthRequest, res: Response) => {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ success: false, message: 'Leave request not found' });
    return;
  }

  const leaveRequest = await LeaveRequest.findById(id);
  if (!leaveRequest) {
    res.status(404).json({ success: false, message: 'Leave request not found' });
    return;
  }

  if (leaveRequest.status !== 'pending') {
    res.status(403).json({
      success: false,
      message: `Cannot reject. Leave request is already ${leaveRequest.status}.`
    });
    return;
  }

  const { rejection_reason } = req.body as { rejection_reason?: string };
  if (!rejection_reason || rejection_reason.trim().length < 10 || rejection_reason.trim().length > 1000) {
    res.status(422).json({
      success: false,
      message: 'Validation errors',
      errors: { rejection_reason: ['rejection_reason must be between 10 and 1000 characters.'] }
    });
    return;
  }

  leaveRequest.status = 'rejected';
  leaveRequest.approved_by = req.leaveUser ? new mongoose.Types.ObjectId(req.leaveUser.id) : null;
  leaveRequest.approved_at = new Date();
  leaveRequest.rejection_reason = rejection_reason.trim();
  await leaveRequest.save();

  await leaveRequest.populate('user_id', 'name email department');
  await leaveRequest.populate('leave_type_id', 'name days_allowed');
  await leaveRequest.populate('approved_by', 'name email');

  const emp = leaveRequest.user_id as unknown as { name?: string; email?: string };
  const lt = leaveRequest.leave_type_id as unknown as { name?: string };
  const approver = leaveRequest.approved_by as unknown as { name?: string };
  if (emp?.email) {
    await notifyEmployeeLeaveRejected({
      employeeName: emp.name || 'Employee',
      employeeEmail: emp.email,
      leaveTypeName: lt?.name || 'Leave',
      startDate: leaveRequest.start_date,
      endDate: leaveRequest.end_date,
      totalDays: leaveRequest.total_days,
      approverName: approver?.name || req.leaveUser?.name || 'Admin',
      approvedAt: leaveRequest.approved_at || new Date(),
      rejectionReason: leaveRequest.rejection_reason || ''
    });
  }

  res.status(200).json({
    success: true,
    message: 'Leave request rejected successfully',
    data: { leave_request: leaveRequest }
  });
});

export const employeeLeaveHistory = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ success: false, message: 'Employee not found' });
    return;
  }

  const employee = await LeaveUser.findById(id);
  if (!employee) {
    res.status(404).json({ success: false, message: 'Employee not found' });
    return;
  }

  if (employee.role !== 'employee') {
    res.status(400).json({ success: false, message: 'User is not an employee' });
    return;
  }

  const currentYear = new Date().getUTCFullYear();
  const yearStart = new Date(Date.UTC(currentYear, 0, 1));
  const yearEnd = new Date(Date.UTC(currentYear, 11, 31, 23, 59, 59, 999));

  const [leaveRequests, leaveTypes] = await Promise.all([
    LeaveRequest.find({ user_id: employee._id })
      .populate('leave_type_id', 'name')
      .populate('approved_by', 'name')
      .sort({ createdAt: -1 }),
    LeaveType.find().sort({ name: 1 })
  ]);

  const thisYearRequests = leaveRequests.filter(
    (r) => r.start_date >= yearStart && r.start_date <= yearEnd
  );

  const leaveBalance = leaveTypes.map((type) => {
    const typeId = type._id.toString();
    const matching = thisYearRequests.filter((r) => {
      const rid =
        typeof r.leave_type_id === 'object' && '_id' in r.leave_type_id
          ? r.leave_type_id._id.toString()
          : String(r.leave_type_id);
      return rid === typeId;
    });
    const usedDays = matching.filter((r) => r.status === 'approved').reduce((s, r) => s + r.total_days, 0);
    const pendingDays = matching.filter((r) => r.status === 'pending').reduce((s, r) => s + r.total_days, 0);
    return {
      leave_type: type.name,
      allowed_days: type.days_allowed,
      used_days: usedDays,
      pending_days: pendingDays,
      remaining_days: type.days_allowed - usedDays - pendingDays
    };
  });

  res.status(200).json({
    success: true,
    data: {
      employee: {
        id: employee._id.toString(),
        name: employee.name,
        email: employee.email,
        department: employee.department ?? null
      },
      statistics: {
        total_requests: leaveRequests.length,
        approved: leaveRequests.filter((r) => r.status === 'approved').length,
        rejected: leaveRequests.filter((r) => r.status === 'rejected').length,
        pending: leaveRequests.filter((r) => r.status === 'pending').length,
        year: currentYear
      },
      leave_balance: leaveBalance,
      leave_history: leaveRequests
    }
  });
});

export const monthlyReport = asyncHandler(async (req: Request, res: Response) => {
  const now = new Date();
  const month = Number(req.query.month ?? now.getUTCMonth() + 1);
  const year = Number(req.query.year ?? now.getUTCFullYear());

  if (!Number.isInteger(month) || month < 1 || month > 12) {
    res.status(422).json({ success: false, message: 'Invalid month. Must be between 1 and 12.' });
    return;
  }

  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  const leaveRequests = await LeaveRequest.find({
    start_date: { $gte: start, $lte: end }
  })
    .populate('user_id', 'name department')
    .populate('leave_type_id', 'name')
    .sort({ start_date: 1 });

  const byLeaveTypeMap = new Map<string, { leave_type: string; count: number; total_days: number }>();
  const byDeptMap = new Map<string, { department: string; count: number; total_days: number }>();

  for (const r of leaveRequests) {
    const ltObj = r.leave_type_id as unknown as { name?: string };
    const ltName = ltObj?.name || 'Unknown';
    const ltCur = byLeaveTypeMap.get(ltName) || { leave_type: ltName, count: 0, total_days: 0 };
    ltCur.count += 1;
    ltCur.total_days += r.total_days;
    byLeaveTypeMap.set(ltName, ltCur);

    const uObj = r.user_id as unknown as { department?: string | null };
    const dept = uObj?.department || 'N/A';
    const dCur = byDeptMap.get(dept) || { department: dept, count: 0, total_days: 0 };
    dCur.count += 1;
    dCur.total_days += r.total_days;
    byDeptMap.set(dept, dCur);
  }

  res.status(200).json({
    success: true,
    data: {
      period: {
        month,
        year,
        month_name: formatMonthYear(year, month)
      },
      summary: {
        total_requests: leaveRequests.length,
        approved: leaveRequests.filter((r) => r.status === 'approved').length,
        rejected: leaveRequests.filter((r) => r.status === 'rejected').length,
        pending: leaveRequests.filter((r) => r.status === 'pending').length,
        total_days_requested: leaveRequests.reduce((s, r) => s + r.total_days, 0),
        total_days_approved: leaveRequests.filter((r) => r.status === 'approved').reduce((s, r) => s + r.total_days, 0)
      },
      by_leave_type: Array.from(byLeaveTypeMap.values()),
      by_department: Array.from(byDeptMap.values()),
      requests: leaveRequests
    }
  });
});
