import type { Request, Response } from 'express';
import { AuditLogModel } from '../models/audit-log.model.js';
import { AppError, asyncHandler } from '../helpers/api-error.helper.js';
import { assertValidObjectId, serializeAuditLog } from '../helpers/formatter.helper.js';

const LOGIN_LOGOUT_ACTIONS = ['LOGIN', 'LOGOUT', 'USER_LOGIN', 'USER_LOGOUT'];

export const getAllAuditLogs = asyncHandler(async (_req: Request, res: Response) => {
  const logs = await AuditLogModel.find().sort({ timestamp: -1 }).limit(1000);
  res.status(200).json(logs.map(serializeAuditLog));
});

export const getLoginLogoutLogs = asyncHandler(async (_req: Request, res: Response) => {
  const logs = await AuditLogModel.find({ action: { $in: LOGIN_LOGOUT_ACTIONS } })
    .sort({ timestamp: -1 })
    .limit(1000);
  res.status(200).json(logs.map(serializeAuditLog));
});

export const getAuditLogsByDateRange = asyncHandler(async (req: Request, res: Response) => {
  const startRaw = typeof req.query.startDate === 'string' ? req.query.startDate : '';
  const endRaw = typeof req.query.endDate === 'string' ? req.query.endDate : '';

  if (!startRaw || !endRaw) {
    throw new AppError(400, 'startDate and endDate query parameters are required');
  }

  const start = new Date(startRaw);
  const end = new Date(endRaw);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new AppError(400, 'Invalid ISO date format for startDate or endDate');
  }

  const logs = await AuditLogModel.find({ timestamp: { $gte: start, $lte: end } }).sort({ timestamp: -1 });
  res.status(200).json(logs.map(serializeAuditLog));
});

export const getAuditLogsByUser = asyncHandler(async (req: Request, res: Response) => {
  const userId = String(req.params.userId || '');
  assertValidObjectId(userId, 'user ID');

  const logs = await AuditLogModel.find({ userId }).sort({ timestamp: -1 });
  res.status(200).json(logs.map(serializeAuditLog));
});

export const deleteAllAuditLogs = asyncHandler(async (_req: Request, res: Response) => {
  await AuditLogModel.deleteMany({});
  res.status(204).send();
});

export const deleteLoginLogoutLogs = asyncHandler(async (_req: Request, res: Response) => {
  await AuditLogModel.deleteMany({ action: { $in: LOGIN_LOGOUT_ACTIONS } });
  res.status(204).send();
});
