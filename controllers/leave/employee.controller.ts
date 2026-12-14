import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { LeaveUser, type LeaveUserRole } from '../../models/leave/User.js';
import { hashPassword } from '../../helpers/password.helper.js';
import { isValidEmail } from '../../helpers/saasify-validation.helper.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';
import type { LeaveAuthRequest } from '../../types/leave.types.js';

export const index = asyncHandler(async (_req: Request, res: Response) => {
  const employees = await LeaveUser.find({ role: 'employee' })
    .select('name email department phone createdAt')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    message: 'Employees retrieved successfully',
    data: {
      employees: employees.map((e) => ({
        id: e._id.toString(),
        name: e.name,
        email: e.email,
        department: e.department ?? null,
        phone: e.phone ?? null,
        created_at: e.createdAt.toISOString()
      })),
      total: employees.length
    }
  });
});

export const show = asyncHandler(async (req: LeaveAuthRequest, res: Response) => {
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

  if (req.leaveUser?.role === 'employee' && req.leaveUser.id !== employee._id.toString()) {
    res.status(403).json({
      success: false,
      message: 'Unauthorized. You can only view your own profile.'
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: {
      employee: {
        id: employee._id.toString(),
        name: employee.name,
        email: employee.email,
        role: employee.role,
        department: employee.department ?? null,
        phone: employee.phone ?? null,
        created_at: employee.createdAt.toISOString()
      }
    }
  });
});

export const update = asyncHandler(async (req: LeaveAuthRequest, res: Response) => {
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

  if (req.leaveUser?.role === 'employee' && req.leaveUser.id !== employee._id.toString()) {
    res.status(403).json({
      success: false,
      message: 'Unauthorized. You can only update your own profile.'
    });
    return;
  }

  const { name, email, department, phone, password, password_confirmation, role } = req.body as {
    name?: string;
    email?: string;
    department?: string | null;
    phone?: string | null;
    password?: string;
    password_confirmation?: string;
    role?: LeaveUserRole;
  };

  if (email !== undefined) {
    if (!isValidEmail(email)) {
      res.status(422).json({ success: false, message: 'Validation errors', errors: { email: ['Invalid email address.'] } });
      return;
    }
    const normalized = email.trim().toLowerCase();
    const dup = await LeaveUser.findOne({ email: normalized, _id: { $ne: employee._id } }).lean();
    if (dup) {
      res.status(422).json({ success: false, message: 'Validation errors', errors: { email: ['The email has already been taken.'] } });
      return;
    }
    employee.email = normalized;
  }

  if (name !== undefined) employee.name = name.trim();
  if (department !== undefined) employee.department = department ? department.trim() : null;
  if (phone !== undefined) employee.phone = phone ? phone.trim() : null;

  if (password !== undefined) {
    if (password.length < 8) {
      res.status(422).json({ success: false, message: 'Validation errors', errors: { password: ['Password must be at least 8 characters.'] } });
      return;
    }
    if (password_confirmation !== undefined && password !== password_confirmation) {
      res.status(422).json({ success: false, message: 'Validation errors', errors: { password: ['Password confirmation does not match.'] } });
      return;
    }
    employee.password = await hashPassword(password);
  }

  if (
    role !== undefined &&
    (role === 'admin' || role === 'employee') &&
    req.leaveUser?.role === 'admin' &&
    req.leaveUser.id !== employee._id.toString()
  ) {
    employee.role = role;
  }

  await employee.save();

  res.status(200).json({
    success: true,
    message: 'Employee updated successfully',
    data: {
      employee: {
        id: employee._id.toString(),
        name: employee.name,
        email: employee.email,
        role: employee.role,
        department: employee.department ?? null,
        phone: employee.phone ?? null
      }
    }
  });
});

export const destroy = asyncHandler(async (req: LeaveAuthRequest, res: Response) => {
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

  if (req.leaveUser && req.leaveUser.id === employee._id.toString()) {
    res.status(403).json({ success: false, message: 'You cannot delete your own account' });
    return;
  }

  const employeeName = employee.name;
  await LeaveUser.deleteOne({ _id: employee._id });

  res.status(200).json({
    success: true,
    message: `Employee '${employeeName}' deleted successfully`
  });
});
