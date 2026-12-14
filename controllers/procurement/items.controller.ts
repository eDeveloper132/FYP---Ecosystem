import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { ProcurementItem } from '../../models/procurement/Item.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';

export const getAllItems = asyncHandler(async (_req: Request, res: Response) => {
  const items = await ProcurementItem.find();
  res.status(200).json(items);
});

export const createNewItem = asyncHandler(async (req: Request, res: Response) => {
  const { itemName, supplierName, price } = req.body as {
    itemName?: string;
    supplierName?: string;
    price?: number;
  };
  const numericPrice = Number(price);

  if (!itemName?.trim() || !supplierName?.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
    res.status(400).json({ message: 'Item name, supplier name, and a positive price are required.' });
    return;
  }

  const result = await ProcurementItem.create({
    itemName: itemName.trim(),
    supplierName: supplierName.trim(),
    price: numericPrice
  });

  res.status(201).json(result);
});

export const updateItem = asyncHandler(async (req: Request, res: Response) => {
  const { id, itemName, supplierName, price } = req.body as {
    id?: string;
    itemName?: string;
    supplierName?: string;
    price?: number;
  };
  if (!id || !mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid ID parameter is required.' });
    return;
  }

  const item = await ProcurementItem.findById(id);
  if (!item) {
    res.status(404).json({ message: `No item matches ID ${id}.` });
    return;
  }

  if (itemName?.trim()) item.itemName = itemName.trim();
  if (supplierName?.trim()) item.supplierName = supplierName.trim();
  if (price !== undefined) {
    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      res.status(400).json({ message: 'Price must be a positive number.' });
      return;
    }
    item.price = numericPrice;
  }

  const result = await item.save();
  res.status(200).json(result);
});

export const deleteItem = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.body as { id?: string };
  if (!id || !mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid item ID required.' });
    return;
  }

  const item = await ProcurementItem.findById(id);
  if (!item) {
    res.status(404).json({ message: `No item matches ID ${id}.` });
    return;
  }

  const result = await item.deleteOne();
  res.status(200).json(result);
});

export const getItem = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid item ID required.' });
    return;
  }

  const item = await ProcurementItem.findById(id);
  if (!item) {
    res.status(404).json({ message: `No item matches ID ${id}.` });
    return;
  }

  res.status(200).json(item);
});
