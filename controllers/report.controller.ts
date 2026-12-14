import type { Request, Response } from 'express';
import { BillModel } from '../models/bill.model.js';
import { MedicineModel } from '../models/medicine.model.js';
import { BatchModel } from '../models/batch.model.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../helpers/api-error.helper.js';
import { assertValidObjectId, isBatchExpired, round2 } from '../helpers/formatter.helper.js';

function parseDateRange(req: Request): { start: Date; end: Date } {
  const startRaw = typeof req.query.startDate === 'string' ? req.query.startDate : '';
  const endRaw = typeof req.query.endDate === 'string' ? req.query.endDate : '';

  if (!startRaw || !endRaw) {
    throw new AppError(400, 'startDate and endDate query parameters (YYYY-MM-DD) are required');
  }

  const start = new Date(`${startRaw}T00:00:00.000Z`);
  const end = new Date(`${endRaw}T23:59:59.999Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new AppError(400, 'Invalid date format. Use YYYY-MM-DD');
  }

  return { start, end };
}

async function buildSalesReport(filter: Record<string, unknown>) {
  const bills = await BillModel.find({ ...filter, cancelled: false }).sort({ billDate: 1 }).lean();

  let totalSales = 0;
  let totalGst = 0;
  let totalCash = 0;
  let totalUpi = 0;
  let totalCard = 0;

  const dailyMap = new Map<string, { date: string; billCount: number; totalAmount: number }>();

  for (const bill of bills) {
    totalSales = round2(totalSales + Number(bill.totalAmount || 0));
    totalGst = round2(totalGst + Number(bill.totalGst || 0));

    for (const p of bill.payments || []) {
      const amt = Number(p.amount || 0);
      if (p.mode === 'CASH') totalCash = round2(totalCash + amt);
      else if (p.mode === 'UPI') totalUpi = round2(totalUpi + amt);
      else if (p.mode === 'CARD') totalCard = round2(totalCard + amt);
    }

    const dayKey = new Date(bill.billDate).toISOString().slice(0, 10);
    const cur = dailyMap.get(dayKey) || { date: dayKey, billCount: 0, totalAmount: 0 };
    cur.billCount += 1;
    cur.totalAmount = round2(cur.totalAmount + Number(bill.totalAmount || 0));
    dailyMap.set(dayKey, cur);
  }

  return {
    totalBills: bills.length,
    totalSales,
    totalGst,
    totalCash,
    totalUpi,
    totalCard,
    dailySales: Array.from(dailyMap.values())
  };
}

export const getSalesReport = asyncHandler(async (req: Request, res: Response) => {
  const { start, end } = parseDateRange(req);
  const report = await buildSalesReport({ billDate: { $gte: start, $lte: end } });
  res.status(200).json(report);
});

export const getCashierSalesReport = asyncHandler(async (req: Request, res: Response) => {
  const cashierId = String(req.params.cashierId || '');
  assertValidObjectId(cashierId, 'cashier ID');
  const { start, end } = parseDateRange(req);

  const report = await buildSalesReport({
    cashierId,
    billDate: { $gte: start, $lte: end }
  });
  res.status(200).json(report);
});

export const getGstReport = asyncHandler(async (req: Request, res: Response) => {
  const { start, end } = parseDateRange(req);
  const bills = await BillModel.find({
    cancelled: false,
    billDate: { $gte: start, $lte: end }
  }).lean();

  const breakupMap = new Map<
    string,
    {
      hsnCode: string;
      medicineName: string;
      gstPercentage: number;
      taxableAmount: number;
      cgst: number;
      sgst: number;
      totalGst: number;
    }
  >();

  let totalGst = 0;

  for (const bill of bills) {
    for (const item of bill.items || []) {
      const key = `${item.hsnCode}::${item.medicineName}::${item.gstPercentage}`;
      const taxable = round2(item.unitPrice * item.quantity);
      const gst = round2(item.gstAmount);
      const halfGst = round2(gst / 2);

      const cur = breakupMap.get(key) || {
        hsnCode: item.hsnCode,
        medicineName: item.medicineName,
        gstPercentage: item.gstPercentage,
        taxableAmount: 0,
        cgst: 0,
        sgst: 0,
        totalGst: 0
      };

      cur.taxableAmount = round2(cur.taxableAmount + taxable);
      cur.cgst = round2(cur.cgst + halfGst);
      cur.sgst = round2(cur.sgst + (gst - halfGst));
      cur.totalGst = round2(cur.totalGst + gst);
      breakupMap.set(key, cur);

      totalGst = round2(totalGst + gst);
    }
  }

  const totalCgst = round2(totalGst / 2);
  const totalSgst = round2(totalGst - totalCgst);

  res.status(200).json({
    totalCgst,
    totalSgst,
    totalGst,
    gstBreakup: Array.from(breakupMap.values())
  });
});

export const getStockReport = asyncHandler(async (_req: Request, res: Response) => {
  const threshold = env.defaultLowStockThreshold;
  const [medicines, batches] = await Promise.all([
    MedicineModel.find().sort({ name: 1 }).lean(),
    BatchModel.find().lean()
  ]);

  const batchesByMed = new Map<string, typeof batches>();
  for (const b of batches) {
    const key = b.medicineId.toString();
    const list = batchesByMed.get(key) || [];
    list.push(b);
    batchesByMed.set(key, list);
  }

  let totalStockQuantity = 0;
  let availableStockQuantity = 0;
  let expiredStockQuantity = 0;
  let lowStockMedicines = 0;
  let outOfStockMedicines = 0;
  let totalStockValue = 0;

  const lowStockItems: Array<{
    medicineId: string;
    medicineName: string;
    manufacturer: string;
    availableStock: number;
    lowStockThreshold: number;
    averageSellingPrice: number;
  }> = [];

  const expiredStock: Array<{
    batchId: string;
    medicineName: string;
    batchNumber: string;
    expiryDate: string;
    quantity: number;
    purchasePrice: number;
    stockValue: number;
  }> = [];

  const medicineStock: Array<{
    medicineId: string;
    medicineName: string;
    manufacturer: string;
    category: string | null;
    hsnCode: string;
    totalStock: number;
    availableStock: number;
    expiredStock: number;
    lowStock: boolean;
    outOfStock: boolean;
    stockValue: number;
  }> = [];

  for (const med of medicines) {
    const medBatches = batchesByMed.get(med._id.toString()) || [];
    let medTotal = 0;
    let medAvailable = 0;
    let medExpired = 0;
    let medValue = 0;
    let priceSum = 0;
    let priceCount = 0;

    for (const b of medBatches) {
      const qty = Number(b.quantityAvailable || 0);
      const val = round2(qty * Number(b.purchasePrice || 0));
      medTotal += qty;
      medValue = round2(medValue + val);

      if (isBatchExpired(b.expiryDate)) {
        medExpired += qty;
        if (qty > 0) {
          expiredStock.push({
            batchId: b._id.toString(),
            medicineName: med.name,
            batchNumber: b.batchNumber,
            expiryDate: new Date(b.expiryDate).toISOString().slice(0, 10),
            quantity: qty,
            purchasePrice: round2(b.purchasePrice),
            stockValue: val
          });
        }
      } else {
        medAvailable += qty;
        priceSum += Number(b.sellingPrice || 0);
        priceCount += 1;
      }
    }

    totalStockQuantity += medTotal;
    availableStockQuantity += medAvailable;
    expiredStockQuantity += medExpired;
    totalStockValue = round2(totalStockValue + medValue);

    const isOut = medAvailable === 0;
    const isLow = medAvailable > 0 && medAvailable <= threshold;
    if (isOut) outOfStockMedicines += 1;
    if (isLow) {
      lowStockMedicines += 1;
      lowStockItems.push({
        medicineId: med._id.toString(),
        medicineName: med.name,
        manufacturer: med.manufacturer,
        availableStock: medAvailable,
        lowStockThreshold: threshold,
        averageSellingPrice: priceCount > 0 ? round2(priceSum / priceCount) : 0
      });
    }

    medicineStock.push({
      medicineId: med._id.toString(),
      medicineName: med.name,
      manufacturer: med.manufacturer,
      category: med.category ?? null,
      hsnCode: med.hsnCode,
      totalStock: medTotal,
      availableStock: medAvailable,
      expiredStock: medExpired,
      lowStock: isLow,
      outOfStock: isOut,
      stockValue: medValue
    });
  }

  res.status(200).json({
    totalMedicines: medicines.length,
    totalStockQuantity,
    availableStockQuantity,
    lowStockMedicines,
    outOfStockMedicines,
    expiredStockQuantity,
    totalStockValue,
    lowStockItems,
    expiredStock,
    medicineStock
  });
});
