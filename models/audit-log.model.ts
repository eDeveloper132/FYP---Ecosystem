import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface IAuditLog extends Document {
  userId?: Types.ObjectId | null;
  username: string;
  fullName: string;
  role: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  oldValue?: string | null;
  newValue?: string | null;
  timestamp: Date;
  ipAddress?: string | null;
}

const auditLogSchema = new Schema<IAuditLog>({
  userId: { type: Schema.Types.ObjectId, ref: 'MedicPOSUser', default: null, index: true },
  username: { type: String, required: true, index: true },
  fullName: { type: String, required: true },
  role: { type: String, required: true },
  action: { type: String, required: true, index: true },
  entityType: { type: String, required: true },
  entityId: { type: String, default: '' },
  description: { type: String, required: true },
  oldValue: { type: String, default: null },
  newValue: { type: String, default: null },
  timestamp: { type: Date, default: () => new Date(), index: true },
  ipAddress: { type: String, default: null }
});

export const AuditLogModel: Model<IAuditLog> =
  (mongoose.models.MedicPOSAuditLog as Model<IAuditLog> | undefined) ||
  mongoose.model<IAuditLog>('MedicPOSAuditLog', auditLogSchema, 'medicpos_audit_logs');
