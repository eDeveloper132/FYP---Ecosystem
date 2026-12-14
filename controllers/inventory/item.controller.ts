import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { InventoryItem } from '../../models/inventory/Item.js';
import { InventoryCategory } from '../../models/inventory/Category.js';
import { InventoryBusiness } from '../../models/inventory/Business.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';

export const listItems = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};
  if (typeof req.query.business_id === 'string' && mongoose.isValidObjectId(req.query.business_id)) {
    filter.business = new mongoose.Types.ObjectId(req.query.business_id);
  }
  if (typeof req.query.category_id === 'string' && mongoose.isValidObjectId(req.query.category_id)) {
    filter.category = new mongoose.Types.ObjectId(req.query.category_id);
  }

  const items = await InventoryItem.find(filter)
    .populate('category', 'name')
    .populate('business', 'name')
    .sort({ created_on: -1 });
  res.status(200).json(items);
});

export const getItemById = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Item not found.' });
    return;
  }

  const item = await InventoryItem.findById(pk)
    .populate('category', 'name')
    .populate('business', 'name');
  if (!item) {
    res.status(404).json({ error: 'Item not found.' });
    return;
  }

  res.status(200).json(item);
});

export const createItem = asyncHandler(async (req: Request, res: Response) => {
  const { name, price, description, category, business } = req.body as {
    name?: string;
    price?: number;
    description?: string;
    category?: string;
    business?: string;
  };
  const numPrice = Number(price);

  if (
    !name?.trim() ||
    name.trim().length > 40 ||
    !Number.isFinite(numPrice) ||
    numPrice < 0 ||
    !description?.trim() ||
    !category ||
    !mongoose.isValidObjectId(category) ||
    !business ||
    !mongoose.isValidObjectId(business)
  ) {
    res.status(400).json({
      error: 'name (max 40 chars), non-negative price, description, valid category ID, and valid business ID are required.'
    });
    return;
  }

  const [catExists, bizExists] = await Promise.all([
    InventoryCategory.exists({ _id: category }),
    InventoryBusiness.exists({ _id: business })
  ]);
  if (!catExists || !bizExists) {
    res.status(400).json({ error: 'Referenced category or business does not exist.' });
    return;
  }

  const created = await InventoryItem.create({
    name: name.trim(),
    price: numPrice,
    description: description.trim(),
    category: new mongoose.Types.ObjectId(category),
    business: new mongoose.Types.ObjectId(business)
  });

  res.status(201).json(created);
});

export const updateItem = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Item not found.' });
    return;
  }

  const item = await InventoryItem.findById(pk);
  if (!item) {
    res.status(404).json({ error: 'Item not found.' });
    return;
  }

  const { name, price, description, category, business } = req.body as {
    name?: string;
    price?: number;
    description?: string;
    category?: string;
    business?: string;
  };

  if (name !== undefined) {
    if (!name.trim() || name.trim().length > 40) {
      res.status(400).json({ error: 'name must be 1–40 characters.' });
      return;
    }
    item.name = name.trim();
  }
  if (price !== undefined) {
    const numPrice = Number(price);
    if (!Number.isFinite(numPrice) || numPrice < 0) {
      res.status(400).json({ error: 'price must be non-negative.' });
      return;
    }
    item.price = numPrice;
  }
  if (description !== undefined) item.description = description.trim();
  if (category !== undefined) {
    if (!mongoose.isValidObjectId(category) || !(await InventoryCategory.exists({ _id: category }))) {
      res.status(400).json({ error: 'Valid category ID is required.' });
      return;
    }
    item.category = new mongoose.Types.ObjectId(category);
  }
  if (business !== undefined) {
    if (!mongoose.isValidObjectId(business) || !(await InventoryBusiness.exists({ _id: business }))) {
      res.status(400).json({ error: 'Valid business ID is required.' });
      return;
    }
    item.business = new mongoose.Types.ObjectId(business);
  }

  await item.save();
  res.status(200).json(item);
});

export const deleteItem = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Item not found.' });
    return;
  }

  const item = await InventoryItem.findById(pk);
  if (!item) {
    res.status(404).json({ error: 'Item not found.' });
    return;
  }

  await item.deleteOne();
  res.status(204).send();
});
