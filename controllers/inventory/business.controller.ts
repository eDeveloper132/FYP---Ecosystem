import type { Response } from 'express';
import mongoose from 'mongoose';
import { InventoryBusiness } from '../../models/inventory/Business.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';
import type { InventoryAuthRequest } from '../../types/inventory.types.js';

export const getBusinesses = asyncHandler(async (req: InventoryAuthRequest, res: Response) => {
  const user = req.inventoryUser;
  if (!user) {
    res.status(401).json({ error: 'User not authenticated' });
    return;
  }

  const pk = (typeof req.query.pk === 'string' && req.query.pk) || (req.params.pk ? String(req.params.pk) : '');
  const filter: Record<string, unknown> = {};

  if (user.user_type === 'CLIENT') {
    filter.owner = new mongoose.Types.ObjectId(user.id);
  } else if (user.user_type === 'WORKER') {
    if (!user.business?.id) {
      res.status(403).json({ error: 'Worker has no associated business.' });
      return;
    }
    filter._id = new mongoose.Types.ObjectId(user.business.id);
  }

  if (pk) {
    if (!mongoose.isValidObjectId(pk)) {
      res.status(404).json({ error: 'Business not found' });
      return;
    }
    const scopedFilter =
      user.user_type === 'WORKER'
        ? { _id: filter._id && filter._id.toString() === pk ? filter._id : new mongoose.Types.ObjectId('000000000000000000000000') }
        : { ...filter, _id: new mongoose.Types.ObjectId(pk) };

    const biz = await InventoryBusiness.findOne(scopedFilter);
    if (!biz) {
      res.status(404).json({ error: 'Business not found' });
      return;
    }
    res.status(200).json(biz);
    return;
  }

  const businesses = await InventoryBusiness.find(filter).sort({ created_on: -1 });
  res.status(200).json(businesses);
});

export const createBusiness = asyncHandler(async (req: InventoryAuthRequest, res: Response) => {
  const user = req.inventoryUser;
  if (!user) {
    res.status(401).json({ error: 'User not authenticated' });
    return;
  }

  if (user.user_type === 'WORKER') {
    res.status(403).json({ error: 'Workers cannot create businesses.' });
    return;
  }

  const { name } = req.body as { name?: string };
  if (!name?.trim() || name.trim().length > 100) {
    res.status(400).json({ name: ['Business name is required (max 100 chars).'] });
    return;
  }

  const trimmed = name.trim();
  const exists = await InventoryBusiness.findOne({ name: trimmed }).lean();
  if (exists) {
    res.status(400).json({ name: ['A business with this name already exists.'] });
    return;
  }

  const created = await InventoryBusiness.create({
    name: trimmed,
    owner: new mongoose.Types.ObjectId(user.id)
  });

  res.status(201).json({
    data: created,
    user
  });
});

export const updateBusiness = asyncHandler(async (req: InventoryAuthRequest, res: Response) => {
  const user = req.inventoryUser;
  if (!user) {
    res.status(401).json({ error: 'User not authenticated' });
    return;
  }
  if (user.user_type === 'WORKER') {
    res.status(403).json({ error: 'Workers cannot update businesses.' });
    return;
  }

  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Business not found' });
    return;
  }

  const biz = await InventoryBusiness.findById(pk);
  if (!biz) {
    res.status(404).json({ error: 'Business not found' });
    return;
  }

  if (user.user_type === 'CLIENT' && biz.owner.toString() !== user.id) {
    res.status(403).json({ error: 'You can only update your own businesses.' });
    return;
  }

  const { name } = req.body as { name?: string };
  if (!name?.trim() || name.trim().length > 100) {
    res.status(400).json({ name: ['Business name is required (max 100 chars).'] });
    return;
  }

  const dup = await InventoryBusiness.findOne({ name: name.trim(), _id: { $ne: biz._id } }).lean();
  if (dup) {
    res.status(400).json({ name: ['A business with this name already exists.'] });
    return;
  }

  biz.name = name.trim();
  await biz.save();
  res.status(200).json(biz);
});

export const deleteBusiness = asyncHandler(async (req: InventoryAuthRequest, res: Response) => {
  const user = req.inventoryUser;
  if (!user) {
    res.status(401).json({ error: 'User not authenticated' });
    return;
  }
  if (user.user_type === 'WORKER') {
    res.status(403).json({ error: 'Workers cannot delete businesses.' });
    return;
  }

  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Business not found' });
    return;
  }

  const biz = await InventoryBusiness.findById(pk);
  if (!biz) {
    res.status(404).json({ error: 'Business not found' });
    return;
  }

  if (user.user_type === 'CLIENT' && biz.owner.toString() !== user.id) {
    res.status(403).json({ error: 'You can only delete your own businesses.' });
    return;
  }

  await biz.deleteOne();
  res.status(204).send();
});
