import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import type { IUser } from '../models/user.model.js';
import type { IMedicine } from '../models/medicine.model.js';
import type { IBatch } from '../models/batch.model.js';
import type { IBill } from '../models/bill.model.js';
import type { IReturn } from '../models/return.model.js';
import type { IAuditLog } from '../models/audit-log.model.js';
import type { PaymentMode } from '../types/medicpos.types.js';
import { AppError } from './api-error.helper.js';

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function assertValidObjectId(id: string, label = 'ID'): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, `Invalid ${label}: ${id}`);
  }
}

export function isBatchExpired(expiryDate: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(expiryDate).getTime() < today.getTime();
}

export function generateBillNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `BILL${y}${m}${d}${suffix}`;
}

export function generateReturnNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `RET${y}${m}${d}${suffix}`;
}

export function generatePaymentReference(mode: PaymentMode): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = randomBytes(2).toString('hex').toUpperCase();
  return `${mode}-${ts}-${rand}`;
}

export function serializeUser(user: IUser) {
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    active: user.active,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString()
  };
}

export function serializeMedicine(
  med: IMedicine,
  stock?: { totalStock: number; availableStock: number; expiredStock: number; lowStockThreshold: number }
) {
  const availableStock = stock?.availableStock ?? 0;
  const totalStock = stock?.totalStock ?? 0;
  const expiredStock = stock?.expiredStock ?? 0;
  const threshold = stock?.lowStockThreshold ?? 10;

  return {
    id: med._id.toString(),
    name: med.name,
    manufacturer: med.manufacturer,
    category: med.category ?? null,
    barcode: med.barcode ?? null,
    hsnCode: med.hsnCode,
    gstPercentage: med.gstPercentage,
    prescriptionRequired: med.prescriptionRequired,
    status: med.status,
    totalStock,
    availableStock,
    expiredStock,
    outOfStock: availableStock === 0,
    lowStock: availableStock > 0 && availableStock <= threshold,
    createdAt: med.createdAt.toISOString(),
    updatedAt: med.updatedAt.toISOString()
  };
}

export function serializeBatch(batch: IBatch, medicineName?: string) {
  const expired = isBatchExpired(batch.expiryDate);
  const medId =
    typeof batch.medicineId === 'object' && '_id' in batch.medicineId
      ? batch.medicineId._id.toString()
      : String(batch.medicineId);

  return {
    id: batch._id.toString(),
    medicineId: medId,
    medicineName: medicineName || '',
    batchNumber: batch.batchNumber,
    expiryDate: batch.expiryDate.toISOString().slice(0, 10),
    purchasePrice: round2(batch.purchasePrice),
    sellingPrice: round2(batch.sellingPrice),
    quantityAvailable: batch.quantityAvailable,
    expired,
    createdAt: batch.createdAt.toISOString(),
    updatedAt: batch.updatedAt.toISOString()
  };
}

export function serializeBill(bill: IBill) {
  return {
    id: bill._id.toString(),
    billNumber: bill.billNumber,
    billDate: bill.billDate.toISOString(),
    cashierId: bill.cashierId.toString(),
    cashierName: bill.cashierName,
    customerName: bill.customerName ?? null,
    customerPhone: bill.customerPhone ?? null,
    subtotal: round2(bill.subtotal),
    totalGst: round2(bill.totalGst),
    totalAmount: round2(bill.totalAmount),
    paymentStatus: bill.paymentStatus,
    cancelled: bill.cancelled,
    cancelReason: bill.cancelReason ?? null,
    items: bill.items.map((item) => ({
      id: item._id.toString(),
      medicineId: item.medicineId.toString(),
      medicineName: item.medicineName,
      hsnCode: item.hsnCode,
      batchId: item.batchId.toString(),
      batchNumber: item.batchNumber,
      quantity: item.quantity,
      unitPrice: round2(item.unitPrice),
      gstPercentage: item.gstPercentage,
      gstAmount: round2(item.gstAmount),
      totalPrice: round2(item.totalAmount),
      totalAmount: round2(item.totalAmount)
    })),
    payments: bill.payments.map((p) => ({
      id: p._id.toString(),
      paymentReference: p.paymentReference,
      mode: p.mode,
      amount: round2(p.amount),
      cashProvided: p.cashProvided ?? null,
      status: p.status,
      paymentDate: p.paymentDate.toISOString()
    }))
  };
}

export function serializeReturn(ret: IReturn) {
  return {
    id: ret._id.toString(),
    returnNumber: ret.returnNumber,
    billId: ret.originalBillId.toString(),
    billNumber: ret.billNumber,
    processedById: ret.processedById.toString(),
    processedByName: ret.processedByName,
    returnDate: ret.returnDate.toISOString(),
    refundAmount: round2(ret.refundAmount),
    reason: ret.reason,
    returnType: ret.returnType,
    items: ret.items.map((i) => ({
      id: i._id.toString(),
      billItemId: i.billItemId.toString(),
      medicineId: i.medicineId.toString(),
      medicineName: i.medicineName,
      batchId: i.batchId.toString(),
      batchNumber: i.batchNumber,
      quantity: i.quantity,
      refundAmount: round2(i.refundAmount)
    }))
  };
}

export function serializeAuditLog(log: IAuditLog) {
  return {
    id: log._id.toString(),
    userId: log.userId ? log.userId.toString() : null,
    username: log.username,
    fullName: log.fullName,
    role: log.role,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    description: log.description,
    oldValue: log.oldValue ?? null,
    newValue: log.newValue ?? null,
    timestamp: log.timestamp.toISOString(),
    ipAddress: log.ipAddress ?? null
  };
}
