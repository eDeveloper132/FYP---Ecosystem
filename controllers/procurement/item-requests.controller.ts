import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { ProcurementItemRequest } from '../../models/procurement/ItemRequest.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';

export const getAllItemRequests = asyncHandler(async (_req: Request, res: Response) => {
  const itemRequests = await ProcurementItemRequest.find();
  res.status(200).json(itemRequests);
});

export const createNewItemRequest = asyncHandler(async (req: Request, res: Response) => {
  const { itemName } = req.body as { itemName?: string };
  if (!itemName?.trim()) {
    res.status(400).json({ message: 'Item name is required.' });
    return;
  }

  const result = await ProcurementItemRequest.create({
    itemName: itemName.trim()
  });

  res.status(201).json(result);
});

export const updateItemRequest = asyncHandler(async (req: Request, res: Response) => {
  const { id, itemName } = req.body as { id?: string; itemName?: string };
  if (!id || !mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid ID parameter is required.' });
    return;
  }

  const itemRequest = await ProcurementItemRequest.findById(id);
  if (!itemRequest) {
    res.status(404).json({ message: `No item request matches ID ${id}.` });
    return;
  }

  if (itemName?.trim()) itemRequest.itemName = itemName.trim();
  const result = await itemRequest.save();
  res.status(200).json(result);
});

export const deleteItemRequest = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.body as { id?: string };
  if (!id || !mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid item request ID required.' });
    return;
  }

  const itemRequest = await ProcurementItemRequest.findById(id);
  if (!itemRequest) {
    res.status(404).json({ message: `No item request matches ID ${id}.` });
    return;
  }

  const result = await itemRequest.deleteOne();
  res.status(200).json(result);
});

export const getItemRequest = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid item request ID required.' });
    return;
  }

  const itemRequest = await ProcurementItemRequest.findById(id);
  if (!itemRequest) {
    res.status(404).json({ message: `No item request matches ID ${id}.` });
    return;
  }

  res.status(200).json(itemRequest);
});
