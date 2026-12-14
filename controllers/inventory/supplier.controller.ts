import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { InventorySupplier } from '../../models/inventory/Supplier.js';
import { isValidEmail } from '../../helpers/saasify-validation.helper.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';

export const listSuppliers = asyncHandler(async (_req: Request, res: Response) => {
  const suppliers = await InventorySupplier.find().sort({ created_on: -1 });
  res.status(200).json(suppliers);
});

export const getSupplierById = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Supplier not found.' });
    return;
  }

  const supplier = await InventorySupplier.findById(pk);
  if (!supplier) {
    res.status(404).json({ error: 'Supplier not found.' });
    return;
  }

  res.status(200).json(supplier);
});

export const createSupplier = asyncHandler(async (req: Request, res: Response) => {
  const { name, phone_number, email } = req.body as {
    name?: string;
    phone_number?: string;
    email?: string;
  };

  if (
    !name?.trim() ||
    name.trim().length > 40 ||
    !phone_number?.trim() ||
    phone_number.trim().length > 40 ||
    !isValidEmail(email)
  ) {
    res.status(400).json({ error: 'name (max 40 chars), phone_number (max 40 chars), and valid email are required.' });
    return;
  }

  const created = await InventorySupplier.create({
    name: name.trim(),
    phone_number: phone_number.trim(),
    email: (email as string).trim().toLowerCase()
  });

  res.status(201).json(created);
});

export const updateSupplier = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Supplier not found.' });
    return;
  }

  const supplier = await InventorySupplier.findById(pk);
  if (!supplier) {
    res.status(404).json({ error: 'Supplier not found.' });
    return;
  }

  const { name, phone_number, email } = req.body as {
    name?: string;
    phone_number?: string;
    email?: string;
  };

  if (name !== undefined) {
    if (!name.trim() || name.trim().length > 40) {
      res.status(400).json({ error: 'name must be 1–40 characters.' });
      return;
    }
    supplier.name = name.trim();
  }
  if (phone_number !== undefined) {
    if (!phone_number.trim() || phone_number.trim().length > 40) {
      res.status(400).json({ error: 'phone_number must be 1–40 characters.' });
      return;
    }
    supplier.phone_number = phone_number.trim();
  }
  if (email !== undefined) {
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Valid email is required.' });
      return;
    }
    supplier.email = email.trim().toLowerCase();
  }

  await supplier.save();
  res.status(200).json(supplier);
});

export const deleteSupplier = asyncHandler(async (req: Request, res: Response) => {
  const pk = String(req.params.pk || '');
  if (!mongoose.isValidObjectId(pk)) {
    res.status(404).json({ error: 'Supplier not found.' });
    return;
  }

  const supplier = await InventorySupplier.findById(pk);
  if (!supplier) {
    res.status(404).json({ error: 'Supplier not found.' });
    return;
  }

  await supplier.deleteOne();
  res.status(204).send();
});
