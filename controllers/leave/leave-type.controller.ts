import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { LeaveType } from '../../models/leave/LeaveType.js';
import { LeaveRequest } from '../../models/leave/LeaveRequest.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';

export const index = asyncHandler(async (_req: Request, res: Response) => {
  const leaveTypes = await LeaveType.find().sort({ name: 1 });

  res.status(200).json({
    success: true,
    message: 'Leave types retrieved successfully',
    data: {
      leave_types: leaveTypes.map((lt) => ({
        id: lt._id.toString(),
        name: lt.name,
        days_allowed: lt.days_allowed,
        description: lt.description ?? null,
        created_at: lt.createdAt.toISOString()
      })),
      total: leaveTypes.length
    }
  });
});

export const show = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ success: false, message: 'Leave type not found' });
    return;
  }

  const lt = await LeaveType.findById(id);
  if (!lt) {
    res.status(404).json({ success: false, message: 'Leave type not found' });
    return;
  }

  res.status(200).json({
    success: true,
    data: {
      leave_type: {
        id: lt._id.toString(),
        name: lt.name,
        days_allowed: lt.days_allowed,
        description: lt.description ?? null,
        created_at: lt.createdAt.toISOString()
      }
    }
  });
});

export const store = asyncHandler(async (req: Request, res: Response) => {
  const { name, days_allowed, description } = req.body as {
    name?: string;
    days_allowed?: number;
    description?: string | null;
  };

  const days = Number(days_allowed);
  const errors: Record<string, string[]> = {};
  if (!name?.trim() || name.trim().length > 100) errors.name = ['Name is required (max 100 chars).'];
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    errors.days_allowed = ['days_allowed must be an integer between 1 and 365.'];
  }

  if (Object.keys(errors).length > 0) {
    res.status(422).json({ success: false, message: 'Validation errors', errors });
    return;
  }

  const exists = await LeaveType.findOne({ name: (name as string).trim() }).lean();
  if (exists) {
    res.status(422).json({
      success: false,
      message: 'Validation errors',
      errors: { name: ['The leave type name has already been taken.'] }
    });
    return;
  }

  const lt = await LeaveType.create({
    name: (name as string).trim(),
    days_allowed: days,
    description: description?.trim() || null
  });

  res.status(201).json({
    success: true,
    message: 'Leave type created successfully',
    data: {
      leave_type: {
        id: lt._id.toString(),
        name: lt.name,
        days_allowed: lt.days_allowed,
        description: lt.description ?? null,
        created_at: lt.createdAt.toISOString()
      }
    }
  });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ success: false, message: 'Leave type not found' });
    return;
  }

  const lt = await LeaveType.findById(id);
  if (!lt) {
    res.status(404).json({ success: false, message: 'Leave type not found' });
    return;
  }

  const { name, days_allowed, description } = req.body as {
    name?: string;
    days_allowed?: number;
    description?: string | null;
  };

  if (name !== undefined) {
    const trimmed = name.trim();
    const dup = await LeaveType.findOne({ name: trimmed, _id: { $ne: lt._id } }).lean();
    if (dup) {
      res.status(422).json({ success: false, message: 'Validation errors', errors: { name: ['Name already taken.'] } });
      return;
    }
    lt.name = trimmed;
  }

  if (days_allowed !== undefined) {
    const days = Number(days_allowed);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      res.status(422).json({ success: false, message: 'Validation errors', errors: { days_allowed: ['Must be 1..365.'] } });
      return;
    }
    lt.days_allowed = days;
  }

  if (description !== undefined) {
    lt.description = description ? description.trim() : null;
  }

  await lt.save();

  res.status(200).json({
    success: true,
    message: 'Leave type updated successfully',
    data: {
      leave_type: {
        id: lt._id.toString(),
        name: lt.name,
        days_allowed: lt.days_allowed,
        description: lt.description ?? null,
        created_at: lt.createdAt.toISOString()
      }
    }
  });
});

export const destroy = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ success: false, message: 'Leave type not found' });
    return;
  }

  const lt = await LeaveType.findById(id);
  if (!lt) {
    res.status(404).json({ success: false, message: 'Leave type not found' });
    return;
  }

  const hasRequests = await LeaveRequest.exists({ leave_type_id: lt._id });
  if (hasRequests) {
    res.status(409).json({
      success: false,
      message: 'Cannot delete leave type. There are existing leave requests associated with this type.'
    });
    return;
  }

  const leaveTypeName = lt.name;
  await LeaveType.deleteOne({ _id: lt._id });

  res.status(200).json({
    success: true,
    message: `Leave type '${leaveTypeName}' deleted successfully`
  });
});
