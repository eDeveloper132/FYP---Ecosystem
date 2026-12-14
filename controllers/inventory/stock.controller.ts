import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { InventoryStock } from '../../models/inventory/Stock.js';
import { InventoryItem } from '../../models/inventory/Item.js';
import { InventoryBusiness } from '../../models/inventory/Business.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';

export const listStocks = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};
  if (typeof req.query.business_id === 'string' && mongoose.isValidObjectId(req.query.business_id)) {
    filter.business = new mongoose.Types.ObjectId(req.query.business_id);
  }
  if (typeof req.query.item_id === 'string' && mongoose.isValidObjectId(req.query.item_id)) {
    filter.item = new mongoose.Types.ObjectId(req.query.item_id);
  }

  const stocks = await InventoryStock.find(filter)
    .populate('item', 'name price')
    .populate('business', 'name')
    .sort({ created_on: -1 });
  res.status(200).json(stocks);
});

export const getStockById = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Stock record not found.' });
    return;
  }

  const stock = await InventoryStock.findById(pk)
    .populate('item', 'name price')
    .populate('business', 'name');
  if (!stock) {
    res.status(404).json({ error: 'Stock record not found.' });
    return;
  }

  res.status(200).json(stock);
});

export const createStock = asyncHandler(async (req: Request, res: Response) => {
  const { item, quantity, business } = req.body as {
    item?: string;
    quantity?: number;
    business?: string;
  };
  const numQty = Number(quantity);

  if (
    !item ||
    !mongoose.isValidObjectId(item) ||
    !business ||
    !mongoose.isValidObjectId(business) ||
    !Number.isFinite(numQty)
  ) {
    res.status(400).json({ error: 'Valid item ID, valid business ID, and numeric quantity are required.' });
    return;
  }

  const [itemExists, bizExists] = await Promise.all([
    InventoryItem.exists({ _id: item }),
    InventoryBusiness.exists({ _id: business })
  ]);
  if (!itemExists || !bizExists) {
    res.status(400).json({ error: 'Referenced item or business does not exist.' });
    return;
  }

  const created = await InventoryStock.create({
    item: new mongoose.Types.ObjectId(item),
    quantity: numQty,
    business: new mongoose.Types.ObjectId(business)
  });

  res.status(201).json(created);
});

export const updateStock = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Stock record not found.' });
    return;
  }

  const stock = await InventoryStock.findById(pk);
  if (!stock) {
    res.status(404).json({ error: 'Stock record not found.' });
    return;
  }

  const { item, quantity, business } = req.body as {
    item?: string;
    quantity?: number;
    business?: string;
  };

  if (quantity !== undefined) {
    const numQty = Number(quantity);
    if (!Number.isFinite(numQty)) {
      res.status(400).json({ error: 'quantity must be numeric.' });
      return;
    }
    stock.quantity = numQty;
  }
  if (item !== undefined) {
    if (!mongoose.isValidObjectId(item) || !(await InventoryItem.exists({ _id: item }))) {
      res.status(400).json({ error: 'Valid item ID is required.' });
      return;
    }
    stock.item = new mongoose.Types.ObjectId(item);
  }
  if (business !== undefined) {
    if (!mongoose.isValidObjectId(business) || !(await InventoryBusiness.exists({ _id: business }))) {
      res.status(400).json({ error: 'Valid business ID is required.' });
      return;
    }
    stock.business = new mongoose.Types.ObjectId(business);
  }

  await stock.save();
  res.status(200).json(stock);
});

export const deleteStock = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Stock record not found.' });
    return;
  }

  const stock = await InventoryStock.findById(pk);
  if (!stock) {
    res.status(404).json({ error: 'Stock record not found.' });
    return;
  }

  await stock.deleteOne();
  res.status(204).send();
});
