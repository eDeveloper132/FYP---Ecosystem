import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { ProcurementEmployee } from '../../models/procurement/Employee.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';

export const getAllEmployees = asyncHandler(async (_req: Request, res: Response) => {
  const employees = await ProcurementEmployee.find();
  res.status(200).json(employees);
});

export const createNewEmployee = asyncHandler(async (req: Request, res: Response) => {
  const { firstname, lastname } = req.body as { firstname?: string; lastname?: string };
  if (!firstname?.trim() || !lastname?.trim()) {
    res.status(400).json({ message: 'First and last names are required.' });
    return;
  }

  const result = await ProcurementEmployee.create({
    firstname: firstname.trim(),
    lastname: lastname.trim()
  });

  res.status(201).json(result);
});

export const updateEmployee = asyncHandler(async (req: Request, res: Response) => {
  const { id, firstname, lastname } = req.body as {
    id?: string;
    firstname?: string;
    lastname?: string;
  };
  if (!id || !mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid ID parameter is required.' });
    return;
  }

  const employee = await ProcurementEmployee.findById(id);
  if (!employee) {
    res.status(404).json({ message: `No employee matches ID ${id}.` });
    return;
  }

  if (firstname?.trim()) employee.firstname = firstname.trim();
  if (lastname?.trim()) employee.lastname = lastname.trim();

  const result = await employee.save();
  res.status(200).json(result);
});

export const deleteEmployee = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.body as { id?: string };
  if (!id || !mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid employee ID required.' });
    return;
  }

  const employee = await ProcurementEmployee.findById(id);
  if (!employee) {
    res.status(404).json({ message: `No employee matches ID ${id}.` });
    return;
  }

  const result = await employee.deleteOne();
  res.status(200).json(result);
});

export const getEmployee = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: 'Valid employee ID required.' });
    return;
  }

  const employee = await ProcurementEmployee.findById(id);
  if (!employee) {
    res.status(404).json({ message: `No employee matches ID ${id}.` });
    return;
  }

  res.status(200).json(employee);
});
