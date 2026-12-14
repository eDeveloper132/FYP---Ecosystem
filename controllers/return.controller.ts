import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { ReturnModel, type IReturnItem } from '../models/return.model.js';
import { BillModel } from '../models/bill.model.js';
import { BatchModel } from '../models/batch.model.js';
import { AppError, asyncHandler } from '../helpers/api-error.helper.js';
import { logAudit } from '../helpers/audit.helper.js';
import {
  assertValidObjectId,
  generateReturnNumber,
  round2,
  serializeBill,
  serializeReturn
} from '../helpers/formatter.helper.js';
import type { AuthRequest, ReturnType } from '../types/medicpos.types.js';

interface ReturnItemInput {
  billItemId?: string;
  quantity?: number;
}

export const processReturn = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) throw new AppError(401, 'Authentication required');

  const { billId, reason, items } = req.body as {
    billId?: string;
    reason?: string;
    items?: ReturnItemInput[];
  };

  if (!billId || !reason?.trim() || !Array.isArray(items) || items.length === 0) {
    throw new AppError(400, 'billId, reason, and at least one return item are required');
  }
  assertValidObjectId(billId, 'bill ID');

  const bill = await BillModel.findById(billId);
  if (!bill) {
    throw new AppError(404, `Bill not found with ID: ${billId}`);
  }

  if (bill.cancelled) {
    throw new AppError(400, 'Cannot process return for a cancelled bill');
  }

  if (bill.paymentStatus !== 'PAID') {
    throw new AppError(400, 'Can only process returns for PAID bills');
  }

  // Calculate already-returned quantities per billItemId
  const existingReturns = await ReturnModel.find({ originalBillId: bill._id }).lean();
  const alreadyReturned = new Map<string, number>();
  for (const r of existingReturns) {
    for (const ri of r.items) {
      const k = ri.billItemId.toString();
      alreadyReturned.set(k, (alreadyReturned.get(k) ?? 0) + ri.quantity);
    }
  }

  const returnItems: Omit<IReturnItem, '_id'>[] = [];
  let totalRefund = 0;
  let isPartial = items.length < bill.items.length;

  for (const reqItem of items) {
    if (!reqItem.billItemId) {
      throw new AppError(400, 'billItemId is required for each return item');
    }
    const qty = Number(reqItem.quantity);
    if (Number.isNaN(qty) || qty < 1) {
      throw new AppError(400, 'Return quantity must be at least 1');
    }

    const billItem = bill.items.find((bi) => bi._id.toString() === String(reqItem.billItemId));
    if (!billItem) {
      throw new AppError(404, `Bill item not found: ${reqItem.billItemId}`);
    }

    const returnedSoFar = alreadyReturned.get(billItem._id.toString()) ?? 0;
    const maxReturnable = billItem.quantity - returnedSoFar;
    if (qty > maxReturnable) {
      throw new AppError(
        400,
        `Return quantity (${qty}) exceeds remaining returnable quantity (${maxReturnable}) for ${billItem.medicineName}`
      );
    }

    if (qty < billItem.quantity) {
      isPartial = true;
    }

    const unitRefund = billItem.totalAmount / billItem.quantity;
    const itemRefund = round2(unitRefund * qty);
    totalRefund = round2(totalRefund + itemRefund);

    returnItems.push({
      billItemId: billItem._id,
      medicineId: billItem.medicineId,
      medicineName: billItem.medicineName,
      batchId: billItem.batchId,
      batchNumber: billItem.batchNumber,
      quantity: qty,
      refundAmount: itemRefund
    });
  }

  // Restore stock to original batches
  for (const ri of returnItems) {
    await BatchModel.updateOne(
      { _id: ri.batchId },
      { $inc: { quantityAvailable: ri.quantity } }
    );
  }

  const returnType: ReturnType = isPartial ? 'PARTIAL' : 'FULL';

  const returnDoc = await ReturnModel.create({
    returnNumber: generateReturnNumber(),
    originalBillId: bill._id,
    billNumber: bill.billNumber,
    processedById: new mongoose.Types.ObjectId(req.user.id),
    processedByName: req.user.fullName || req.user.username,
    returnDate: new Date(),
    refundAmount: totalRefund,
    reason: reason.trim(),
    returnType,
    items: returnItems
  });

  await logAudit({
    user: req.user,
    action: 'PROCESS_RETURN',
    entityType: 'RETURN',
    entityId: returnDoc._id.toString(),
    description: `Processed ${returnType} return ${returnDoc.returnNumber} for bill ${bill.billNumber} (refund: ₹${totalRefund.toFixed(2)})`,
    newValue: { returnNumber: returnDoc.returnNumber, refundAmount: totalRefund, returnType },
    req
  });

  res.status(201).json({
    ...serializeBill(bill),
    returnDetails: serializeReturn(returnDoc)
  });
});

export const getAllReturns = asyncHandler(async (_req: Request, res: Response) => {
  const returns = await ReturnModel.find().sort({ returnDate: -1 });
  res.status(200).json(returns.map(serializeReturn));
});

export const getReturnById = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'return ID');

  const ret = await ReturnModel.findById(id);
  if (!ret) {
    throw new AppError(404, `Return not found with ID: ${id}`);
  }

  res.status(200).json(serializeReturn(ret));
});

export const getReturnsByBillId = asyncHandler(async (req: Request, res: Response) => {
  const billId = String(req.params.billId || '');
  assertValidObjectId(billId, 'bill ID');

  const returns = await ReturnModel.find({ originalBillId: billId }).sort({ returnDate: -1 });
  res.status(200).json(returns.map(serializeReturn));
});
