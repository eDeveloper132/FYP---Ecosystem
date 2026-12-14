import type { Response } from 'express';
import mongoose from 'mongoose';
import { LeaveRequest } from '../../models/leave/LeaveRequest.js';
import { LeaveType } from '../../models/leave/LeaveType.js';
import {
  calculateWorkingDays,
  isPastDate,
  isValidDateRange,
  parseIsoDateStart
} from '../../helpers/leave-date.helper.js';
import { notifyAdminsLeaveSubmitted } from '../../helpers/leave-mail.helper.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';
import type { LeaveAuthRequest } from '../../types/leave.types.js';

export const index = asyncHandler(async (req: LeaveAuthRequest, res: Response) => {
  const user = req.leaveUser;
  if (!user) {
    res.status(401).json({ success: false, message: 'Unauthenticated' });
    return;
  }

  const filter: Record<string, unknown> = {};
  if (user.role === 'employee') {
    filter.user_id = new mongoose.Types.ObjectId(user.id);
  }
  if (typeof req.query.status === 'string' && req.query.status) {
    filter.status = req.query.status;
  }
  if (typeof req.query.leave_type_id === 'string' && mongoose.isValidObjectId(req.query.leave_type_id)) {
    filter.leave_type_id = new mongoose.Types.ObjectId(req.query.leave_type_id);
  }
  if (typeof req.query.from_date === 'string') {
    const d = parseIsoDateStart(req.query.from_date);
    if (d) filter.start_date = { $gte: d };
  }
  if (typeof req.query.to_date === 'string') {
    const d = parseIsoDateStart(req.query.to_date);
    if (d) filter.end_date = { $lte: d };
  }

  const leaveRequests = await LeaveRequest.find(filter)
    .populate('user_id', 'name email department')
    .populate('leave_type_id', 'name days_allowed')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    message: 'Leave requests retrieved successfully',
    data: {
      leave_requests: leaveRequests,
      total: leaveRequests.length
    }
  });
});

export const show = asyncHandler(async (req: LeaveAuthRequest, res: Response) => {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ success: false, message: 'Leave request not found' });
    return;
  }

  const leaveRequest = await LeaveRequest.findById(id)
    .populate('user_id', 'name email department role phone')
    .populate('leave_type_id', 'name days_allowed description')
    .populate('approved_by', 'name email');

  if (!leaveRequest) {
    res.status(404).json({ success: false, message: 'Leave request not found' });
    return;
  }

  const ownerId =
    typeof leaveRequest.user_id === 'object' && '_id' in leaveRequest.user_id
      ? leaveRequest.user_id._id.toString()
      : String(leaveRequest.user_id);

  if (req.leaveUser?.role === 'employee' && ownerId !== req.leaveUser.id) {
    res.status(403).json({
      success: false,
      message: 'Unauthorized. You can only view your own leave requests.'
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: { leave_request: leaveRequest }
  });
});

export const store = asyncHandler(async (req: LeaveAuthRequest, res: Response) => {
  const user = req.leaveUser;
  if (!user) {
    res.status(401).json({ success: false, message: 'Unauthenticated' });
    return;
  }

  const { leave_type_id, start_date, end_date, reason } = req.body as {
    leave_type_id?: string;
    start_date?: string;
    end_date?: string;
    reason?: string;
  };

  if (!leave_type_id || !mongoose.isValidObjectId(leave_type_id)) {
    res.status(422).json({ success: false, message: 'Validation errors', errors: { leave_type_id: ['Valid leave_type_id is required.'] } });
    return;
  }

  const leaveType = await LeaveType.findById(leave_type_id);
  if (!leaveType) {
    res.status(422).json({ success: false, message: 'Validation errors', errors: { leave_type_id: ['Selected leave type does not exist.'] } });
    return;
  }

  if (!start_date || !end_date || !isValidDateRange(start_date, end_date)) {
    res.status(422).json({
      success: false,
      message: 'Invalid date range. Start date must be before or equal to end date.'
    });
    return;
  }

  if (isPastDate(start_date)) {
    res.status(422).json({
      success: false,
      message: 'Start date must be today or a future date.'
    });
    return;
  }

  if (!reason || reason.trim().length < 10 || reason.trim().length > 1000) {
    res.status(422).json({
      success: false,
      message: 'Reason must be between 10 and 1000 characters.'
    });
    return;
  }

  const startObj = parseIsoDateStart(start_date)!;
  const endObj = parseIsoDateStart(end_date)!;
  const totalDays = calculateWorkingDays(startObj, endObj);

  if (totalDays === 0) {
    res.status(422).json({
      success: false,
      message: 'Leave request must include at least one working day.'
    });
    return;
  }

  // Check overlapping non-rejected leave requests
  const hasOverlap = await LeaveRequest.exists({
    user_id: new mongoose.Types.ObjectId(user.id),
    status: { $ne: 'rejected' },
    start_date: { $lte: endObj },
    end_date: { $gte: startObj }
  });

  if (hasOverlap) {
    res.status(409).json({
      success: false,
      message: 'You already have a leave request for these dates.'
    });
    return;
  }

  // Check leave balance for current year
  const year = new Date().getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));

  const approvedSameType = await LeaveRequest.find({
    user_id: new mongoose.Types.ObjectId(user.id),
    leave_type_id: leaveType._id,
    status: 'approved',
    start_date: { $gte: yearStart, $lte: yearEnd }
  }).lean();

  const usedDays = approvedSameType.reduce((sum, r) => sum + Number(r.total_days || 0), 0);
  const remainingDays = leaveType.days_allowed - usedDays;

  if (totalDays > remainingDays) {
    res.status(422).json({
      success: false,
      message: `Insufficient leave balance. You have ${remainingDays} days remaining for ${leaveType.name}.`
    });
    return;
  }

  const leaveRequest = await LeaveRequest.create({
    user_id: new mongoose.Types.ObjectId(user.id),
    leave_type_id: leaveType._id,
    start_date: startObj,
    end_date: endObj,
    total_days: totalDays,
    reason: reason.trim(),
    status: 'pending'
  });

  await leaveRequest.populate('user_id', 'name email department');
  await leaveRequest.populate('leave_type_id', 'name days_allowed');

  const populatedUser = leaveRequest.user_id as unknown as {
    name?: string;
    email?: string;
    department?: string | null;
  };
  await notifyAdminsLeaveSubmitted({
    employeeName: populatedUser?.name || user.name,
    employeeEmail: populatedUser?.email || user.email,
    employeeDepartment: populatedUser?.department ?? user.department ?? null,
    leaveTypeName: leaveType.name,
    startDate: leaveRequest.start_date,
    endDate: leaveRequest.end_date,
    totalDays: leaveRequest.total_days,
    reason: leaveRequest.reason
  });

  res.status(201).json({
    success: true,
    message: 'Leave request submitted successfully',
    data: {
      leave_request: leaveRequest,
      remaining_balance: remainingDays - totalDays
    }
  });
});

export const update = asyncHandler(async (req: LeaveAuthRequest, res: Response) => {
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

  if (req.leaveUser?.role === 'employee' && leaveRequest.user_id.toString() !== req.leaveUser.id) {
    res.status(403).json({
      success: false,
      message: 'Unauthorized. You can only update your own leave requests.'
    });
    return;
  }

  if (leaveRequest.status !== 'pending') {
    res.status(403).json({
      success: false,
      message: `Cannot update leave request. Current status: ${leaveRequest.status}`
    });
    return;
  }

  const { leave_type_id, start_date, end_date, reason } = req.body as {
    leave_type_id?: string;
    start_date?: string;
    end_date?: string;
    reason?: string;
  };

  if (leave_type_id !== undefined) {
    if (!mongoose.isValidObjectId(leave_type_id) || !(await LeaveType.exists({ _id: leave_type_id }))) {
      res.status(422).json({ success: false, message: 'Selected leave type does not exist.' });
      return;
    }
    leaveRequest.leave_type_id = new mongoose.Types.ObjectId(leave_type_id);
  }

  if (start_date !== undefined) {
    const s = parseIsoDateStart(start_date);
    if (!s || isPastDate(s)) {
      res.status(422).json({ success: false, message: 'Invalid start_date.' });
      return;
    }
    leaveRequest.start_date = s;
  }

  if (end_date !== undefined) {
    const e = parseIsoDateStart(end_date);
    if (!e) {
      res.status(422).json({ success: false, message: 'Invalid end_date.' });
      return;
    }
    leaveRequest.end_date = e;
  }

  if (reason !== undefined) {
    if (reason.trim().length < 10 || reason.trim().length > 1000) {
      res.status(422).json({ success: false, message: 'Reason must be between 10 and 1000 characters.' });
      return;
    }
    leaveRequest.reason = reason.trim();
  }

  if (start_date !== undefined || end_date !== undefined) {
    if (!isValidDateRange(leaveRequest.start_date, leaveRequest.end_date)) {
      res.status(422).json({ success: false, message: 'Invalid date range.' });
      return;
    }
    leaveRequest.total_days = calculateWorkingDays(leaveRequest.start_date, leaveRequest.end_date);
  }

  await leaveRequest.save();
  await leaveRequest.populate('user_id', 'name email department');
  await leaveRequest.populate('leave_type_id', 'name days_allowed');

  res.status(200).json({
    success: true,
    message: 'Leave request updated successfully',
    data: { leave_request: leaveRequest }
  });
});

export const destroy = asyncHandler(async (req: LeaveAuthRequest, res: Response) => {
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

  if (req.leaveUser?.role === 'employee' && leaveRequest.user_id.toString() !== req.leaveUser.id) {
    res.status(403).json({
      success: false,
      message: 'Unauthorized. You can only delete your own leave requests.'
    });
    return;
  }

  if (leaveRequest.status !== 'pending') {
    res.status(403).json({
      success: false,
      message: `Cannot delete leave request. Current status: ${leaveRequest.status}`
    });
    return;
  }

  await LeaveRequest.deleteOne({ _id: leaveRequest._id });

  res.status(200).json({
    success: true,
    message: 'Leave request deleted successfully'
  });
});
