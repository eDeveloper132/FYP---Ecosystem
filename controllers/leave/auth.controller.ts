import type { Request, Response } from 'express';
import { LeaveUser } from '../../models/leave/User.js';
import { comparePassword, hashPassword } from '../../helpers/password.helper.js';
import { jwtCenter } from '../../helpers/jwt-center.js';
import { isValidEmail } from '../../helpers/saasify-validation.helper.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';
import type { LeaveAuthRequest } from '../../types/leave.types.js';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, password_confirmation, department, phone } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    password_confirmation?: string;
    department?: string | null;
    phone?: string | null;
  };

  const errors: Record<string, string[]> = {};
  if (!name?.trim()) errors.name = ['The name field is required.'];
  if (!isValidEmail(email)) errors.email = ['The email must be a valid email address.'];
  if (!password || password.length < 8) errors.password = ['The password must be at least 8 characters.'];
  if (password_confirmation !== undefined && password !== password_confirmation) {
    errors.password = ['The password confirmation does not match.'];
  }

  if (Object.keys(errors).length > 0) {
    res.status(422).json({ success: false, message: 'Validation errors', errors });
    return;
  }

  const normalizedEmail = (email as string).trim().toLowerCase();
  const exists = await LeaveUser.findOne({ email: normalizedEmail }).lean();
  if (exists) {
    res.status(422).json({
      success: false,
      message: 'Validation errors',
      errors: { email: ['The email has already been taken.'] }
    });
    return;
  }

  const hashedPassword = await hashPassword(password as string);
  const user = await LeaveUser.create({
    name: (name as string).trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: 'employee',
    department: department?.trim() || null,
    phone: phone?.trim() || null
  });

  const token = jwtCenter.sign('leave', { sub: user._id.toString(), role: user.role });

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department ?? null,
        phone: user.phone ?? null
      },
      token,
      token_type: 'Bearer'
    }
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!isValidEmail(email) || !password) {
    res.status(422).json({
      success: false,
      message: 'Validation errors',
      errors: { email: ['Valid email and password are required.'] }
    });
    return;
  }

  const user = await LeaveUser.findOne({ email: email.trim().toLowerCase() });
  if (!user || !(await comparePassword(password, user.password))) {
    res.status(401).json({ success: false, message: 'Invalid credentials' });
    return;
  }

  const token = jwtCenter.sign('leave', { sub: user._id.toString(), role: user.role });

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department ?? null,
        phone: user.phone ?? null
      },
      token,
      token_type: 'Bearer'
    }
  });
});

export const logout = asyncHandler(async (req: LeaveAuthRequest, res: Response) => {
  if (req.leaveToken) {
    await jwtCenter.revoke(req.leaveToken);
  }
  res.status(200).json({ success: true, message: 'Logout successful' });
});

export const me = (req: LeaveAuthRequest, res: Response): void => {
  const user = req.leaveUser;
  if (!user) {
    res.status(401).json({ success: false, message: 'Unauthenticated' });
    return;
  }

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        phone: user.phone,
        created_at: user.createdAt.toISOString()
      }
    }
  });
};
