import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { ProcurementUser, type IProcurementRoles } from '../../models/procurement/User.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';
import { PROCUREMENT_ROLES } from '../../types/procurement.types.js';

export const getAllUsers = asyncHandler(async (_req: Request, res: Response) => {
  const users = await ProcurementUser.find().select('-password -refreshToken');
  res.status(200).json(users);
});

export const getUser = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid user ID required.' });
    return;
  }

  const user = await ProcurementUser.findById(id).select('-password -refreshToken');
  if (!user) {
    res.status(404).json({ message: `User ID ${id} not found.` });
    return;
  }

  res.status(200).json(user);
});

export const updateUserRoles = asyncHandler(async (req: Request, res: Response) => {
  const { id, roles, companyname } = req.body as {
    id?: string;
    roles?: Partial<IProcurementRoles>;
    companyname?: string;
  };
  if (!id || !mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid user ID required.' });
    return;
  }

  const user = await ProcurementUser.findById(id);
  if (!user) {
    res.status(404).json({ message: `User ID ${id} not found.` });
    return;
  }

  if (companyname?.trim()) user.companyname = companyname.trim();
  if (roles && typeof roles === 'object') {
    const sanitized: IProcurementRoles = { User: PROCUREMENT_ROLES.User };
    for (const key of Object.keys(PROCUREMENT_ROLES) as Array<keyof typeof PROCUREMENT_ROLES>) {
      if (roles[key]) {
        sanitized[key] = PROCUREMENT_ROLES[key];
      }
    }
    user.roles = sanitized;
  }

  await user.save();
  const safe = await ProcurementUser.findById(user._id).select('-password -refreshToken');
  res.status(200).json(safe);
});

export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.body as { id?: string };
  if (!id || !mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid user ID required.' });
    return;
  }

  const user = await ProcurementUser.findById(id);
  if (!user) {
    res.status(404).json({ message: `User ID ${id} not found.` });
    return;
  }

  const result = await user.deleteOne();
  res.status(200).json(result);
});
