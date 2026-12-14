import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { ProcurementPurchasedItem } from '../../models/procurement/PurchasedItem.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';

export const getAllPurchasedItems = asyncHandler(async (_req: Request, res: Response) => {
  const purchasedItems = await ProcurementPurchasedItem.find();
  res.status(200).json(purchasedItems);
});

export const createNewItemPurchase = asyncHandler(async (req: Request, res: Response) => {
  const { itemName, supplierName, price, quantity, companyName, buyerName, purchaseApproved } = req.body as {
    itemName?: string;
    supplierName?: string;
    price?: number;
    quantity?: number;
    companyName?: string;
    buyerName?: string;
    purchaseApproved?: boolean;
  };

  const numPrice = Number(price);
  const numQty = Number(quantity);

  if (
    !itemName?.trim() ||
    !supplierName?.trim() ||
    !companyName?.trim() ||
    !buyerName?.trim() ||
    !Number.isFinite(numPrice) ||
    numPrice <= 0 ||
    !Number.isFinite(numQty) ||
    numQty <= 0
  ) {
    res.status(400).json({
      message: 'itemName, supplierName, companyName, buyerName, positive price, and positive quantity are required.'
    });
    return;
  }

  const result = await ProcurementPurchasedItem.create({
    itemName: itemName.trim(),
    supplierName: supplierName.trim(),
    price: numPrice,
    quantity: numQty,
    companyName: companyName.trim(),
    buyerName: buyerName.trim(),
    purchaseApproved: typeof purchaseApproved === 'boolean' ? purchaseApproved : false
  });

  res.status(201).json(result);
});

export const updateItemPurchase = asyncHandler(async (req: Request, res: Response) => {
  const { id, purchaseApproved } = req.body as { id?: string; purchaseApproved?: boolean };
  if (!id || !mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid ID parameter is required.' });
    return;
  }

  const purchasedItem = await ProcurementPurchasedItem.findById(id);
  if (!purchasedItem) {
    res.status(404).json({ message: `No purchased item matches ID ${id}.` });
    return;
  }

  if (typeof purchaseApproved === 'boolean') {
    purchasedItem.purchaseApproved = purchaseApproved;
  }

  const result = await purchasedItem.save();
  res.status(200).json(result);
});

export const deleteItemPurchase = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.body as { id?: string };
  if (!id || !mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid purchased item ID required.' });
    return;
  }

  const purchasedItem = await ProcurementPurchasedItem.findById(id);
  if (!purchasedItem) {
    res.status(404).json({ message: `No purchased item matches ID ${id}.` });
    return;
  }

  const result = await purchasedItem.deleteOne();
  res.status(200).json(result);
});

export const getItemPurchase = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid purchased item ID required.' });
    return;
  }

  const purchasedItem = await ProcurementPurchasedItem.findById(id);
  if (!purchasedItem) {
    res.status(404).json({ message: `No purchased item matches ID ${id}.` });
    return;
  }

  res.status(200).json(purchasedItem);
});
