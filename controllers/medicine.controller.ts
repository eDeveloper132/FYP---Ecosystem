import type { Request, Response } from 'express';
import { MedicineModel, type IMedicine } from '../models/medicine.model.js';
import { BatchModel } from '../models/batch.model.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../helpers/api-error.helper.js';
import { logAudit } from '../helpers/audit.helper.js';
import { assertValidObjectId, isBatchExpired, serializeMedicine } from '../helpers/formatter.helper.js';
import { MEDICINE_STATUSES, type AuthRequest, type MedicineStatus } from '../types/medicpos.types.js';

async function attachStockToMedicines(medicines: IMedicine[]) {
  if (medicines.length === 0) return [];
  const medIds = medicines.map((m) => m._id);
  const batches = await BatchModel.find({ medicineId: { $in: medIds } }).lean();

  const statsMap = new Map<string, { totalStock: number; availableStock: number; expiredStock: number }>();
  for (const b of batches) {
    const key = b.medicineId.toString();
    const cur = statsMap.get(key) || { totalStock: 0, availableStock: 0, expiredStock: 0 };
    const qty = Number(b.quantityAvailable || 0);
    cur.totalStock += qty;
    if (isBatchExpired(b.expiryDate)) {
      cur.expiredStock += qty;
    } else {
      cur.availableStock += qty;
    }
    statsMap.set(key, cur);
  }

  return medicines.map((m) => {
    const stat = statsMap.get(m._id.toString()) || { totalStock: 0, availableStock: 0, expiredStock: 0 };
    return serializeMedicine(m, { ...stat, lowStockThreshold: env.defaultLowStockThreshold });
  });
}

export const createMedicine = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { name, manufacturer, category, barcode, hsnCode, gstPercentage, prescriptionRequired } = req.body as {
    name?: string;
    manufacturer?: string;
    category?: string | null;
    barcode?: string | null;
    hsnCode?: string;
    gstPercentage?: number;
    prescriptionRequired?: boolean;
  };

  if (!name?.trim() || !manufacturer?.trim() || !hsnCode?.trim()) {
    throw new AppError(400, 'Name, manufacturer, and HSN code are required');
  }

  const gst = Number(gstPercentage ?? 0);
  if (Number.isNaN(gst) || gst < 0 || gst > 100) {
    throw new AppError(400, 'GST percentage must be between 0 and 100');
  }

  const normalizedBarcode = barcode && barcode.trim().length > 0 ? barcode.trim() : undefined;

  const medicine = await MedicineModel.create({
    name: name.trim(),
    manufacturer: manufacturer.trim(),
    category: category?.trim() || null,
    ...(normalizedBarcode ? { barcode: normalizedBarcode } : {}),
    hsnCode: hsnCode.trim(),
    gstPercentage: gst,
    prescriptionRequired: Boolean(prescriptionRequired),
    status: 'ACTIVE'
  });

  await logAudit({
    user: req.user,
    action: 'CREATE_MEDICINE',
    entityType: 'MEDICINE',
    entityId: medicine._id.toString(),
    description: `Created medicine ${medicine.name}`,
    newValue: { name: medicine.name, hsnCode: medicine.hsnCode, gstPercentage: medicine.gstPercentage },
    req
  });

  const [serialized] = await attachStockToMedicines([medicine]);
  res.status(201).json(serialized);
});

export const getAllMedicines = asyncHandler(async (_req: Request, res: Response) => {
  const medicines = await MedicineModel.find().sort({ name: 1 });
  res.status(200).json(await attachStockToMedicines(medicines));
});

export const getMedicineById = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'medicine ID');

  const medicine = await MedicineModel.findById(id);
  if (!medicine) {
    throw new AppError(404, `Medicine not found with ID: ${id}`);
  }

  const [serialized] = await attachStockToMedicines([medicine]);
  res.status(200).json(serialized);
});

export const searchMedicines = asyncHandler(async (req: Request, res: Response) => {
  const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
  if (name.length < 2) {
    throw new AppError(400, 'Search query must be at least 2 characters');
  }

  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escaped, 'i');
  const medicines = await MedicineModel.find({
    status: 'ACTIVE',
    $or: [{ name: regex }, { barcode: regex }, { manufacturer: regex }]
  }).sort({ name: 1 });

  res.status(200).json(await attachStockToMedicines(medicines));
});

export const findMedicineByBarcode = asyncHandler(async (req: Request, res: Response) => {
  const barcode = String(req.params.barcode || '').trim();
  if (!barcode) {
    throw new AppError(400, 'Barcode is required');
  }

  const medicine = await MedicineModel.findOne({ barcode });
  if (!medicine) {
    throw new AppError(404, `Medicine not found for barcode: ${barcode}`);
  }

  const [serialized] = await attachStockToMedicines([medicine]);
  res.status(200).json(serialized);
});

export const searchMedicinesByBarcode = asyncHandler(async (req: Request, res: Response) => {
  const prefix = typeof req.query.prefix === 'string' ? req.query.prefix.trim() : '';
  if (!prefix) {
    throw new AppError(400, 'Barcode prefix is required');
  }

  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const medicines = await MedicineModel.find({
    barcode: new RegExp(`^${escaped}`, 'i')
  }).sort({ name: 1 });

  res.status(200).json(await attachStockToMedicines(medicines));
});

export const updateMedicine = asyncHandler(async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'medicine ID');

  const medicine = await MedicineModel.findById(id);
  if (!medicine) {
    throw new AppError(404, `Medicine not found with ID: ${id}`);
  }

  const oldSnapshot = {
    name: medicine.name,
    manufacturer: medicine.manufacturer,
    hsnCode: medicine.hsnCode,
    gstPercentage: medicine.gstPercentage
  };

  const { name, manufacturer, category, barcode, hsnCode, gstPercentage, prescriptionRequired } = req.body as {
    name?: string;
    manufacturer?: string;
    category?: string | null;
    barcode?: string | null;
    hsnCode?: string;
    gstPercentage?: number;
    prescriptionRequired?: boolean;
  };

  if (name !== undefined) medicine.name = name.trim();
  if (manufacturer !== undefined) medicine.manufacturer = manufacturer.trim();
  if (category !== undefined) medicine.category = category ? category.trim() : null;
  if (barcode !== undefined) {
    const trimmed = barcode ? barcode.trim() : '';
    medicine.barcode = trimmed.length > 0 ? trimmed : undefined;
  }
  if (hsnCode !== undefined) medicine.hsnCode = hsnCode.trim();
  if (gstPercentage !== undefined) {
    const gst = Number(gstPercentage);
    if (Number.isNaN(gst) || gst < 0 || gst > 100) {
      throw new AppError(400, 'GST percentage must be between 0 and 100');
    }
    medicine.gstPercentage = gst;
  }
  if (prescriptionRequired !== undefined) {
    medicine.prescriptionRequired = Boolean(prescriptionRequired);
  }

  await medicine.save();

  await logAudit({
    user: req.user,
    action: 'UPDATE_MEDICINE',
    entityType: 'MEDICINE',
    entityId: medicine._id.toString(),
    description: `Updated medicine ${medicine.name}`,
    oldValue: oldSnapshot,
    newValue: {
      name: medicine.name,
      manufacturer: medicine.manufacturer,
      hsnCode: medicine.hsnCode,
      gstPercentage: medicine.gstPercentage
    },
    req
  });

  const [serialized] = await attachStockToMedicines([medicine]);
  res.status(200).json(serialized);
});

export const updateMedicineStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'medicine ID');

  const statusRaw = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : '';
  if (!MEDICINE_STATUSES.includes(statusRaw as MedicineStatus)) {
    throw new AppError(400, `Invalid status. Allowed values: ${MEDICINE_STATUSES.join(', ')}`);
  }

  const medicine = await MedicineModel.findById(id);
  if (!medicine) {
    throw new AppError(404, `Medicine not found with ID: ${id}`);
  }

  const prevStatus = medicine.status;
  medicine.status = statusRaw as MedicineStatus;
  await medicine.save();

  await logAudit({
    user: req.user,
    action: 'UPDATE_MEDICINE_STATUS',
    entityType: 'MEDICINE',
    entityId: medicine._id.toString(),
    description: `Changed medicine ${medicine.name} status from ${prevStatus} to ${medicine.status}`,
    oldValue: { status: prevStatus },
    newValue: { status: medicine.status },
    req
  });

  const [serialized] = await attachStockToMedicines([medicine]);
  res.status(200).json(serialized);
});

export const deleteMedicine = asyncHandler(async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id || '');
  assertValidObjectId(id, 'medicine ID');

  const medicine = await MedicineModel.findById(id);
  if (!medicine) {
    throw new AppError(404, `Medicine not found with ID: ${id}`);
  }

  const batchCount = await BatchModel.countDocuments({ medicineId: medicine._id });
  if (batchCount > 0) {
    throw new AppError(400, 'Cannot delete medicine while existing batches are linked to it. Delete batches first.');
  }

  await MedicineModel.deleteOne({ _id: medicine._id });

  await logAudit({
    user: req.user,
    action: 'DELETE_MEDICINE',
    entityType: 'MEDICINE',
    entityId: medicine._id.toString(),
    description: `Deleted medicine ${medicine.name}`,
    oldValue: { name: medicine.name, hsnCode: medicine.hsnCode },
    req
  });

  res.status(204).send();
});
