import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { InventoryTransaction, type InventoryTransactionType } from '../../models/inventory/Transaction.js';
import { InventoryItem } from '../../models/inventory/Item.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';

export const listTransactions = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};
  if (req.query.transaction_type === 'purchase' || req.query.transaction_type === 'sale') {
    filter.transaction_type = req.query.transaction_type;
  }
  if (typeof req.query.item_id === 'string' && mongoose.isValidObjectId(req.query.item_id)) {
    filter.item = new mongoose.Types.ObjectId(req.query.item_id);
  }

  const transactions = await InventoryTransaction.find(filter)
    .populate('item', 'name price')
    .sort({ date: -1, created_on: -1 });
  res.status(200).json(transactions);
});

export const getTransactionById = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Transaction not found.' });
    return;
  }

  const tx = await InventoryTransaction.findById(pk).populate('item', 'name price');
  if (!tx) {
    res.status(404).json({ error: 'Transaction not found.' });
    return;
  }

  res.status(200).json(tx);
});

export const createTransaction = asyncHandler(async (req: Request, res: Response) => {
  const { transaction_type, item, quantity, totalPrice, date } = req.body as {
    transaction_type?: InventoryTransactionType;
    item?: string;
    quantity?: number;
    totalPrice?: number;
    date?: string;
  };

  const numQty = Number(quantity);
  if (
    (transaction_type !== 'purchase' && transaction_type !== 'sale') ||
    !item ||
    !mongoose.isValidObjectId(item) ||
    !Number.isFinite(numQty) ||
    numQty < 0
  ) {
    res.status(400).json({
      error: 'transaction_type (purchase|sale), valid item ID, and non-negative quantity are required.'
    });
    return;
  }

  const itemDoc = await InventoryItem.findById(item).lean();
  if (!itemDoc) {
    res.status(400).json({ error: 'Referenced item does not exist.' });
    return;
  }

  const computedTotal =
    totalPrice !== undefined && Number.isFinite(Number(totalPrice)) && Number(totalPrice) >= 0
      ? Number(totalPrice)
      : Number((itemDoc.price * numQty).toFixed(2));

  const txDate = date ? new Date(date) : new Date();
  if (Number.isNaN(txDate.getTime())) {
    res.status(400).json({ error: 'Invalid transaction date.' });
    return;
  }

  const created = await InventoryTransaction.create({
    transaction_type,
    item: new mongoose.Types.ObjectId(item),
    quantity: numQty,
    totalPrice: computedTotal,
    date: txDate
  });

  res.status(201).json(created);
});

export const updateTransaction = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Transaction not found.' });
    return;
  }

  const tx = await InventoryTransaction.findById(pk);
  if (!tx) {
    res.status(404).json({ error: 'Transaction not found.' });
    return;
  }

  const { transaction_type, item, quantity, totalPrice, date } = req.body as {
    transaction_type?: InventoryTransactionType;
    item?: string;
    quantity?: number;
    totalPrice?: number;
    date?: string;
  };

  if (transaction_type !== undefined) {
    if (transaction_type !== 'purchase' && transaction_type !== 'sale') {
      res.status(400).json({ error: 'transaction_type must be purchase or sale.' });
      return;
    }
    tx.transaction_type = transaction_type;
  }
  if (item !== undefined) {
    if (!mongoose.isValidObjectId(item) || !(await InventoryItem.exists({ _id: item }))) {
      res.status(400).json({ error: 'Valid item ID is required.' });
      return;
    }
    tx.item = new mongoose.Types.ObjectId(item);
  }
  if (quantity !== undefined) {
    const numQty = Number(quantity);
    if (!Number.isFinite(numQty) || numQty < 0) {
      res.status(400).json({ error: 'quantity must be non-negative.' });
      return;
    }
    tx.quantity = numQty;
  }
  if (totalPrice !== undefined) {
    const numTotal = Number(totalPrice);
    if (!Number.isFinite(numTotal) || numTotal < 0) {
      res.status(400).json({ error: 'totalPrice must be non-negative.' });
      return;
    }
    tx.totalPrice = numTotal;
  }
  if (date !== undefined) {
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) {
      res.status(400).json({ error: 'Invalid date.' });
      return;
    }
    tx.date = d;
  }

  await tx.save();
  res.status(200).json(tx);
});

export const deleteTransaction = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Transaction not found.' });
    return;
  }

  const tx = await InventoryTransaction.findById(pk);
  if (!tx) {
    res.status(404).json({ error: 'Transaction not found.' });
    return;
  }

  await tx.deleteOne();
  res.status(204).send();
});
