import type { Request, Response } from 'express';
import { BatchModel, type IBatch } from '../models/batch.model.js';
import { MedicineModel } from '../models/medicine.model.js';
import { BillModel } from '../models/bill.model.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../helpers/api-error.helper.js';
import { logAudit } from '../helpers/audit.helper.js';
import { assertValidObjectId, isBatchExpired, serializeBatch } from '../helpers/formatter.helper.js';
import type { AuthRequest } from '../types/medicpos.types.js';

async function serializeBatchesWithMedicineNames(batches: IBatch[]) {
  if (batches.length === 0) return [];
  const medIds = [...new Set(batches.map((b) => b.medicineId.toString()))];
  const meds = await MedicineModel.find({ _id: { $in: medIds } }).select('name').lean();
  const nameMap = new Map(meds.map((m) => [m._id.toString(), m.name]));
  return batches.map((b) => serializeBatch(b, nameMap.get(b.medicineId.toString()) || 'Unknown'));
}

export const createBatch = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { medicineId, batchNumber, expiryDate, purchasePrice, sellingPrice, quantityAvailable } = req.body as {
    medicineId?: string;
    batchNumber?: string;
    expiryDate?: string;
    purchasePrice?: number;
    sellingPrice?: number;
    quantityAvailable?: number;
  };

  if (!medicineId || !batchNumber?.trim() || !expiryDate) {
    throw new AppError(400, 'medicineId, batchNumber, and expiryDate are required');
  }
  assertValidObjectId(medicineId, 'medicine ID');

  const medicine = await MedicineModel.findById(medicineId);
  if (!medicine) {
    throw new AppError(404, `Medicine not found with ID: ${medicineId}`);
  }

  const parsedExpiry = new Date(expiryDate);
  if (Number.isNaN(parsedExpiry.getTime())) {
    throw new AppError(400, 'Invalid expiryDate format');
  }

  const batch = await BatchModel.create({
    medicineId: medicine._id,
    batchNumber: batchNumber.trim(),
    expiryDate: parsedExpiry,
    purchasePrice: Number(purchasePrice ?? 0),
    sellingPrice: Number(sellingPrice ?? 0),
    quantityAvailable: Number(quantityAvailable ?? 0)
  });

  await logAudit({
    user: req.user,
    action: 'CREATE_BATCH',
    entityType: 'BATCH',
    entityId: batch._id.toString(),
    description: `Created batch ${batch.batchNumber} for ${medicine.name} (qty: ${batch.quantityAvailable})`,
    newValue: { batchNumber: batch.batchNumber, quantityAvailable: batch.quantityAvailable },
    req
  });

  res.status(201).json(serializeBatch(batch, medicine.name));
});

export const getBatchesByMedicine = asyncHandler(async (req: Request, res: Response) => {
  const medicineId = String(req.params.medicineId || '');
  assertValidObjectId(medicineId, 'medicine ID');

  const batches = await BatchModel.find({ medicineId }).sort({ expiryDate: 1 });
  res.status(200).json(await serializeBatchesWithMedicineNames(batches));
});

export const getExpiredBatches = asyncHandler(async (_req: Request, res: Response) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const batches = await BatchModel.find({ expiryDate: { $lt: today } }).sort({ expiryDate: 1 });
  res.status(200).json(await serializeBatchesWithMedicineNames(batches));
});

export const getLowStockBatches = asyncHandler(async (req: Request, res: Response) => {
  const threshold = Number(req.query.threshold ?? env.defaultLowStockThreshold);
  const safeThreshold = Number.isNaN(threshold) || threshold < 0 ? env.defaultLowStockThreshold : threshold;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const batches = await BatchModel.find({
    expiryDate: { $gte: today },
    quantityAvailable: { $lte: safeThreshold }
  }).sort({ quantityAvailable: 1, expiryDate: 1 });

  res.status(200).json(await serializeBatchesWithMedicineNames(batches));
});

export const getAllBatches = asyncHandler(async (_req: Request, res: Response) => {
  const batches = await BatchModel.find().sort({ createdAt: -1 });
  res.status(200).json(await serializeBatchesWithMedicineNames(batches));
});

export const getBatchByBarcode = asyncHandler(async (req: Request, res: Response) => {
  const barcode = String(req.params.barcode || '').trim();
  if (!barcode) {
    throw new AppError(400, 'Barcode is required');
  }

  let batch = await BatchModel.findOne({ 'barcodes.barcode': barcode });
  if (!batch) {
    const med = await MedicineModel.findOne({ barcode });
    if (med) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      batch = await BatchModel.findOne({
        medicineId: med._id,
        expiryDate: { $gte: today },
        quantityAvailable: { $gt: 0 }
      }).sort({ expiryDate: 1 });
    }
  }

  if (!batch) {
    throw new AppError(404, `No batch found for barcode: ${barcode}`);
  }

  const [serialized] = await serializeBatchesWithMedicineNames([batch]);
  res.status(200).json(serialized);
});

export const getBatchById = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'batch ID');

  const batch = await BatchModel.findById(id);
  if (!batch) {
    throw new AppError(404, `Batch not found with ID: ${id}`);
  }

  const [serialized] = await serializeBatchesWithMedicineNames([batch]);
  res.status(200).json(serialized);
});

export const updateBatch = asyncHandler(async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'batch ID');

  const batch = await BatchModel.findById(id);
  if (!batch) {
    throw new AppError(404, `Batch not found with ID: ${id}`);
  }

  const oldVal = {
    batchNumber: batch.batchNumber,
    expiryDate: batch.expiryDate,
    purchasePrice: batch.purchasePrice,
    sellingPrice: batch.sellingPrice,
    quantityAvailable: batch.quantityAvailable
  };

  const { batchNumber, expiryDate, purchasePrice, sellingPrice, quantityAvailable } = req.body as {
    batchNumber?: string;
    expiryDate?: string;
    purchasePrice?: number;
    sellingPrice?: number;
    quantityAvailable?: number;
  };

  if (batchNumber !== undefined) batch.batchNumber = batchNumber.trim();
  if (expiryDate !== undefined) {
    const d = new Date(expiryDate);
    if (Number.isNaN(d.getTime())) throw new AppError(400, 'Invalid expiryDate');
    batch.expiryDate = d;
  }
  if (purchasePrice !== undefined) batch.purchasePrice = Number(purchasePrice);
  if (sellingPrice !== undefined) batch.sellingPrice = Number(sellingPrice);
  if (quantityAvailable !== undefined) {
    const q = Number(quantityAvailable);
    if (Number.isNaN(q) || q < 0) throw new AppError(400, 'quantityAvailable must be >= 0');
    batch.quantityAvailable = q;
  }

  await batch.save();

  await logAudit({
    user: req.user,
    action: 'UPDATE_BATCH',
    entityType: 'BATCH',
    entityId: batch._id.toString(),
    description: `Updated batch ${batch.batchNumber}`,
    oldValue: oldVal,
    newValue: {
      batchNumber: batch.batchNumber,
      expiryDate: batch.expiryDate,
      purchasePrice: batch.purchasePrice,
      sellingPrice: batch.sellingPrice,
      quantityAvailable: batch.quantityAvailable
    },
    req
  });

  const [serialized] = await serializeBatchesWithMedicineNames([batch]);
  res.status(200).json(serialized);
});

export const updateStock = asyncHandler(async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'batch ID');

  const { quantityAvailable } = req.body as { quantityAvailable?: number };
  const qty = Number(quantityAvailable);
  if (quantityAvailable === undefined || Number.isNaN(qty) || qty < 0) {
    throw new AppError(400, 'Valid quantityAvailable (>= 0) is required');
  }

  const batch = await BatchModel.findById(id);
  if (!batch) {
    throw new AppError(404, `Batch not found with ID: ${id}`);
  }

  const prevQty = batch.quantityAvailable;
  batch.quantityAvailable = qty;
  await batch.save();

  await logAudit({
    user: req.user,
    action: 'UPDATE_STOCK',
    entityType: 'BATCH',
    entityId: batch._id.toString(),
    description: `Updated stock for batch ${batch.batchNumber} from ${prevQty} to ${qty}`,
    oldValue: { quantityAvailable: prevQty },
    newValue: { quantityAvailable: qty },
    req
  });

  const [serialized] = await serializeBatchesWithMedicineNames([batch]);
  res.status(200).json(serialized);
});

export const deleteBatch = asyncHandler(async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'batch ID');

  const batch = await BatchModel.findById(id);
  if (!batch) {
    throw new AppError(404, `Batch not found with ID: ${id}`);
  }

  const usedInBills = await BillModel.countDocuments({ 'items.batchId': batch._id });
  if (usedInBills > 0) {
    throw new AppError(400, 'Cannot delete batch because it is referenced in existing bills');
  }

  await BatchModel.deleteOne({ _id: batch._id });

  await logAudit({
    user: req.user,
    action: 'DELETE_BATCH',
    entityType: 'BATCH',
    entityId: batch._id.toString(),
    description: `Deleted batch ${batch.batchNumber}`,
    oldValue: { batchNumber: batch.batchNumber, expired: isBatchExpired(batch.expiryDate) },
    req
  });

  res.status(204).send();
});

export const getBarcodesByBatch = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'batch ID');

  const batch = await BatchModel.findById(id);
  if (!batch) {
    throw new AppError(404, `Batch not found with ID: ${id}`);
  }

  res.status(200).json(
    batch.barcodes.map((b) => ({
      id: b._id.toString(),
      batchId: batch._id.toString(),
      barcode: b.barcode,
      sold: b.sold,
      soldAt: b.soldAt ? b.soldAt.toISOString() : null,
      createdAt: b.createdAt.toISOString()
    }))
  );
});

export const addBarcodesToBatch = asyncHandler(async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'batch ID');

  const { barcodes } = req.body as { barcodes?: string[] };
  if (!Array.isArray(barcodes) || barcodes.length === 0) {
    throw new AppError(400, 'barcodes array must contain at least one barcode');
  }

  const batch = await BatchModel.findById(id);
  if (!batch) {
    throw new AppError(404, `Batch not found with ID: ${id}`);
  }

  const existing = new Set(batch.barcodes.map((b) => b.barcode));
  const cleaned = barcodes.map((c) => c.trim()).filter((c) => c.length > 0 && !existing.has(c));
  if (cleaned.length === 0) {
    throw new AppError(400, 'No new unique barcodes to add');
  }

  for (const code of cleaned) {
    batch.barcodes.push({
      barcode: code,
      sold: false,
      soldAt: null,
      createdAt: new Date()
    } as never);
  }
  batch.quantityAvailable += cleaned.length;
  await batch.save();

  await logAudit({
    user: req.user,
    action: 'ADD_BARCODES',
    entityType: 'BATCH',
    entityId: batch._id.toString(),
    description: `Added ${cleaned.length} barcode(s) to batch ${batch.batchNumber}`,
    newValue: { addedCount: cleaned.length },
    req
  });

  res.status(201).json(
    batch.barcodes.slice(-cleaned.length).map((b) => ({
      id: b._id.toString(),
      batchId: batch._id.toString(),
      barcode: b.barcode,
      sold: b.sold,
      soldAt: b.soldAt ? b.soldAt.toISOString() : null,
      createdAt: b.createdAt.toISOString()
    }))
  );
});

export const deleteBarcodesFromBatch = asyncHandler(async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'batch ID');

  const rawIds = req.query.barcodeIds;
  const barcodeIds = Array.isArray(rawIds)
    ? rawIds.map(String)
    : typeof rawIds === 'string'
      ? rawIds.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  if (barcodeIds.length === 0) {
    throw new AppError(400, 'barcodeIds query parameter is required');
  }

  const batch = await BatchModel.findById(id);
  if (!batch) {
    throw new AppError(404, `Batch not found with ID: ${id}`);
  }

  const idSet = new Set(barcodeIds);
  const toDelete = batch.barcodes.filter((b) => idSet.has(b._id.toString()));
  if (toDelete.some((b) => b.sold)) {
    throw new AppError(400, 'Cannot delete already sold barcodes');
  }

  batch.barcodes = batch.barcodes.filter((b) => !idSet.has(b._id.toString()));
  batch.quantityAvailable = Math.max(0, batch.quantityAvailable - toDelete.length);
  await batch.save();

  await logAudit({
    user: req.user,
    action: 'DELETE_BARCODES',
    entityType: 'BATCH',
    entityId: batch._id.toString(),
    description: `Deleted ${toDelete.length} barcode(s) from batch ${batch.batchNumber}`,
    req
  });

  res.status(204).send();
});
