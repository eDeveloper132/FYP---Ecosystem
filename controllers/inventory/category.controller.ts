import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { InventoryCategory } from '../../models/inventory/Category.js';
import { InventoryBusiness } from '../../models/inventory/Business.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';

export const listCategories = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};
  if (typeof req.query.business_id === 'string' && mongoose.isValidObjectId(req.query.business_id)) {
    filter.business = new mongoose.Types.ObjectId(req.query.business_id);
  }

  const categories = await InventoryCategory.find(filter)
    .populate('business', 'name')
    .sort({ created_on: -1 });
  res.status(200).json(categories);
});

export const getCategoryById = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }

  const category = await InventoryCategory.findById(pk).populate('business', 'name');
  if (!category) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }

  res.status(200).json(category);
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const { name, description, business } = req.body as {
    name?: string;
    description?: string;
    business?: string;
  };

  if (!name?.trim() || name.trim().length > 40 || !description?.trim() || !business || !mongoose.isValidObjectId(business)) {
    res.status(400).json({ error: 'name (max 40 chars), description, and valid business ID are required.' });
    return;
  }

  if (!(await InventoryBusiness.exists({ _id: business }))) {
    res.status(400).json({ error: 'Specified business does not exist.' });
    return;
  }

  const created = await InventoryCategory.create({
    name: name.trim(),
    description: description.trim(),
    business: new mongoose.Types.ObjectId(business)
  });

  res.status(201).json(created);
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }

  const category = await InventoryCategory.findById(pk);
  if (!category) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }

  const { name, description, business } = req.body as {
    name?: string;
    description?: string;
    business?: string;
  };

  if (name !== undefined) {
    if (!name.trim() || name.trim().length > 40) {
      res.status(400).json({ error: 'name must be 1–40 characters.' });
      return;
    }
    category.name = name.trim();
  }
  if (description !== undefined) category.description = description.trim();
  if (business !== undefined) {
    if (!mongoose.isValidObjectId(business) || !(await InventoryBusiness.exists({ _id: business }))) {
      res.status(400).json({ error: 'Valid business ID is required.' });
      return;
    }
    category.business = new mongoose.Types.ObjectId(business);
  }

  await category.save();
  res.status(200).json(category);
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }

  const category = await InventoryCategory.findById(pk);
  if (!category) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }

  await category.deleteOne();
  res.status(204).send();
});
