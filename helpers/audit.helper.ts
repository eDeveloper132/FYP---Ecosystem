import type { Request } from 'express';
import mongoose from 'mongoose';
import { AuditLogModel } from '../models/audit-log.model.js';
import type { AuthenticatedUser } from '../types/medicpos.types.js';

export function extractClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export interface AuditEntryInput {
  user?: AuthenticatedUser | null | undefined;
  username?: string | undefined;
  fullName?: string | undefined;
  role?: string | undefined;
  action: string;
  entityType: string;
  entityId?: string | undefined;
  description: string;
  oldValue?: unknown;
  newValue?: unknown;
  req?: Request | undefined;
}

export async function logAudit(entry: AuditEntryInput): Promise<void> {
  try {
    const userId =
      entry.user?.id && mongoose.isValidObjectId(entry.user.id)
        ? new mongoose.Types.ObjectId(entry.user.id)
        : null;

    await AuditLogModel.create({
      userId,
      username: entry.user?.username || entry.username || 'system',
      fullName: entry.user?.fullName || entry.fullName || 'System',
      role: entry.user?.role || entry.role || 'SYSTEM',
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId || '',
      description: entry.description,
      oldValue: entry.oldValue !== undefined && entry.oldValue !== null ? JSON.stringify(entry.oldValue) : null,
      newValue: entry.newValue !== undefined && entry.newValue !== null ? JSON.stringify(entry.newValue) : null,
      timestamp: new Date(),
      ipAddress: entry.req ? extractClientIp(entry.req) : null
    });
  } catch (err) {
    // Audit failures should never break primary business operations
    console.error('Audit logging error:', err);
  }
}
