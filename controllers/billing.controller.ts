import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { BillModel, type IBillItem, type IPayment } from '../models/bill.model.js';
import { MedicineModel } from '../models/medicine.model.js';
import { BatchModel } from '../models/batch.model.js';
import { AppError, asyncHandler } from '../helpers/api-error.helper.js';
import { logAudit } from '../helpers/audit.helper.js';
import {
  assertValidObjectId,
  generateBillNumber,
  generatePaymentReference,
  round2,
  serializeBill
} from '../helpers/formatter.helper.js';
import { generateBillPdf } from '../helpers/pdf.helper.js';
import { PAYMENT_MODES, type AuthRequest, type PaymentMode, type PaymentStatus } from '../types/medicpos.types.js';

interface BillItemInput {
  medicineId?: string;
  barcode?: string;
  quantity?: number;
}

interface PaymentInput {
  mode?: PaymentMode;
  amount?: number;
  cashProvided?: number | null;
  paymentReference?: string;
}

export const createBill = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) throw new AppError(401, 'Authentication required');

  const { customerName, customerPhone, items, payments } = req.body as {
    customerName?: string | null;
    customerPhone?: string | null;
    items?: BillItemInput[];
    payments?: PaymentInput[];
  };

  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError(400, 'At least one bill item is required');
  }

  if (!Array.isArray(payments) || payments.length === 0) {
    throw new AppError(400, 'At least one payment entry is required');
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Track pending deductions per batch so duplicate items in the same bill cannot oversell a batch
  const pendingDeductions = new Map<string, number>();
  const resolvedItems: Omit<IBillItem, '_id'>[] = [];
  let subtotal = 0;
  let totalGst = 0;

  for (const itemReq of items) {
    const qty = Number(itemReq.quantity);
    if (Number.isNaN(qty) || qty < 1) {
      throw new AppError(400, 'Item quantity must be at least 1');
    }

    let medicine = null;
    if (itemReq.barcode && itemReq.barcode.trim()) {
      medicine = await MedicineModel.findOne({ barcode: itemReq.barcode.trim() });
    } else if (itemReq.medicineId) {
      assertValidObjectId(itemReq.medicineId, 'medicine ID');
      medicine = await MedicineModel.findById(itemReq.medicineId);
    } else {
      throw new AppError(400, 'Either medicineId or barcode must be provided for each item');
    }

    if (!medicine) {
      throw new AppError(404, 'Medicine not found for one of the bill items');
    }

    // FEFO: earliest non-expired batch with sufficient remaining stock
    const candidateBatches = await BatchModel.find({
      medicineId: medicine._id,
      expiryDate: { $gte: today },
      quantityAvailable: { $gt: 0 }
    }).sort({ expiryDate: 1 });

    const chosenBatch = candidateBatches.find((b) => {
      const reserved = pendingDeductions.get(b._id.toString()) ?? 0;
      return b.quantityAvailable - reserved >= qty;
    });

    if (!chosenBatch) {
      throw new AppError(400, `Insufficient non-expired stock for ${medicine.name} (requested: ${qty})`);
    }

    const batchKey = chosenBatch._id.toString();
    pendingDeductions.set(batchKey, (pendingDeductions.get(batchKey) ?? 0) + qty);

    const unitPrice = round2(chosenBatch.sellingPrice);
    const itemSubtotal = round2(unitPrice * qty);
    const gstAmount = round2((itemSubtotal * medicine.gstPercentage) / 100);
    const itemTotal = round2(itemSubtotal + gstAmount);

    resolvedItems.push({
      medicineId: medicine._id,
      medicineName: medicine.name,
      hsnCode: medicine.hsnCode,
      batchId: chosenBatch._id,
      batchNumber: chosenBatch.batchNumber,
      quantity: qty,
      unitPrice,
      gstPercentage: medicine.gstPercentage,
      gstAmount,
      totalAmount: itemTotal
    });

    subtotal = round2(subtotal + itemSubtotal);
    totalGst = round2(totalGst + gstAmount);
  }

  const totalAmount = round2(subtotal + totalGst);

  const resolvedPayments: Omit<IPayment, '_id'>[] = [];
  let totalPaid = 0;

  for (const payReq of payments) {
    const mode = payReq.mode;
    if (!mode || !PAYMENT_MODES.includes(mode)) {
      throw new AppError(400, `Invalid payment mode. Allowed: ${PAYMENT_MODES.join(', ')}`);
    }

    const amount = round2(Number(payReq.amount));
    if (Number.isNaN(amount) || amount <= 0) {
      throw new AppError(400, 'Payment amount must be greater than 0');
    }

    resolvedPayments.push({
      paymentReference: payReq.paymentReference?.trim() || generatePaymentReference(mode),
      mode,
      amount,
      cashProvided: mode === 'CASH' && payReq.cashProvided !== undefined && payReq.cashProvided !== null
        ? round2(Number(payReq.cashProvided))
        : null,
      status: 'COMPLETED',
      paymentDate: new Date()
    });
    totalPaid = round2(totalPaid + amount);
  }

  if (totalPaid <= 0) {
    throw new AppError(400, 'Total payment must be positive');
  }

  const paymentStatus: PaymentStatus = totalPaid >= totalAmount ? 'PAID' : 'PARTIALLY_PAID';

  // Deduct stock from chosen batches
  for (const [batchId, qty] of pendingDeductions.entries()) {
    await BatchModel.updateOne(
      { _id: batchId, quantityAvailable: { $gte: qty } },
      { $inc: { quantityAvailable: -qty } }
    );
  }

  const bill = await BillModel.create({
    billNumber: generateBillNumber(),
    billDate: new Date(),
    cashierId: new mongoose.Types.ObjectId(req.user.id),
    cashierName: req.user.fullName || req.user.username,
    customerName: customerName?.trim() || null,
    customerPhone: customerPhone?.trim() || null,
    items: resolvedItems,
    payments: resolvedPayments,
    subtotal,
    totalGst,
    totalAmount,
    paymentStatus,
    cancelled: false
  });

  await logAudit({
    user: req.user,
    action: 'CREATE_BILL',
    entityType: 'BILL',
    entityId: bill._id.toString(),
    description: `Created bill ${bill.billNumber} for ₹${bill.totalAmount.toFixed(2)} (${bill.paymentStatus})`,
    newValue: { billNumber: bill.billNumber, totalAmount: bill.totalAmount, paymentStatus: bill.paymentStatus },
    req
  });

  res.status(201).json(serializeBill(bill));
});

export const getAllBills = asyncHandler(async (_req: Request, res: Response) => {
  const bills = await BillModel.find().sort({ billDate: -1 });
  res.status(200).json(bills.map(serializeBill));
});

export const getBillById = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'bill ID');

  const bill = await BillModel.findById(id);
  if (!bill) {
    throw new AppError(404, `Bill not found with ID: ${id}`);
  }

  res.status(200).json(serializeBill(bill));
});

export const getBillByNumber = asyncHandler(async (req: Request, res: Response) => {
  const billNumber = String(req.params.billNumber || '').trim();
  if (!billNumber) {
    throw new AppError(400, 'Bill number is required');
  }

  const bill = await BillModel.findOne({ billNumber });
  if (!bill) {
    throw new AppError(404, `Bill not found with number: ${billNumber}`);
  }

  res.status(200).json(serializeBill(bill));
});

export const cancelBill = asyncHandler(async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'bill ID');

  const reason =
    typeof req.query.reason === 'string' && req.query.reason.trim()
      ? req.query.reason.trim()
      : typeof (req.body as { reason?: string })?.reason === 'string'
        ? (req.body as { reason: string }).reason.trim()
        : '';

  if (!reason) {
    throw new AppError(400, 'Cancellation reason is required');
  }

  const bill = await BillModel.findById(id);
  if (!bill) {
    throw new AppError(404, `Bill not found with ID: ${id}`);
  }

  if (bill.cancelled) {
    throw new AppError(400, 'Bill is already cancelled');
  }

  // Restore stock for each bill item
  for (const item of bill.items) {
    await BatchModel.updateOne(
      { _id: item.batchId },
      { $inc: { quantityAvailable: item.quantity } }
    );
  }

  bill.cancelled = true;
  bill.cancelReason = reason;
  bill.paymentStatus = 'CANCELLED';
  await bill.save();

  await logAudit({
    user: req.user,
    action: 'CANCEL_BILL',
    entityType: 'BILL',
    entityId: bill._id.toString(),
    description: `Cancelled bill ${bill.billNumber}. Reason: ${reason}`,
    newValue: { cancelled: true, reason },
    req
  });

  res.status(200).json({ message: 'Bill cancelled and stock restored' });
});

export const downloadBillPdf = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'bill ID');

  const bill = await BillModel.findById(id);
  if (!bill) {
    throw new AppError(404, `Bill not found with ID: ${id}`);
  }

  const serialized = serializeBill(bill);
  const pdfBuffer = generateBillPdf(serialized);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="Bill_${serialized.billNumber}.pdf"`);
  res.setHeader('Content-Length', String(pdfBuffer.length));
  res.status(200).send(pdfBuffer);
});
