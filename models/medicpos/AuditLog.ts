import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type MedicPosAuditActionType =
  | 'BILL_CREATED'
  | 'BILL_CANCELLED'
  | 'PAYMENT_RECEIVED'
  | 'REFUND_PROCESSED'
  | 'STOCK_ADJUSTED'
  | 'STOCK_UPDATED'
  | 'PRICE_OVERRIDE'
  | 'MEDICINE_ADDED'
  | 'MEDICINE_UPDATED'
  | 'MEDICINE_DELETED'
  | 'BATCH_ADDED'
  | 'BATCH_UPDATED'
  | 'BATCH_DELETED'
  | 'USER_LOGIN'
  | 'USER_LOGOUT'
  | 'USER_PASSWORD_CHANGED'
  | 'USER_STATUS_CHANGED';

export interface IMedicPosAuditLog extends Document {
  user: Types.ObjectId;
  action: MedicPosAuditActionType;
  entityType: string;
  entityId?: string;
  description?: string;
  oldValue?: string;
  newValue?: string;
  timestamp: Date;
  ipAddress?: string;
}

export const MedicPosAuditLogSchema = new Schema<IMedicPosAuditLog>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'MedicPosUser',
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      index: true,
      enum: [
        'BILL_CREATED',
        'BILL_CANCELLED',
        'PAYMENT_RECEIVED',
        'REFUND_PROCESSED',
        'STOCK_ADJUSTED',
        'STOCK_UPDATED',
        'PRICE_OVERRIDE',
        'MEDICINE_ADDED',
        'MEDICINE_UPDATED',
        'MEDICINE_DELETED',
        'BATCH_ADDED',
        'BATCH_UPDATED',
        'BATCH_DELETED',
        'USER_LOGIN',
        'USER_LOGOUT',
        'USER_PASSWORD_CHANGED',
        'USER_STATUS_CHANGED',
      ],
    },
    entityType: {
      type: String,
      required: true,
      maxlength: 100,
    },
    entityId: {
      type: String,
      maxlength: 100,
    },
    description: {
      type: String,
    },
    oldValue: {
      type: String,
    },
    newValue: {
      type: String,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    ipAddress: {
      type: String,
      maxlength: 50,
    },
  },
  { collection: 'medicpos_audit_logs' }
);

export const MedicPosAuditLog: Model<IMedicPosAuditLog> =
  (mongoose.models.MedicPosAuditLog as Model<IMedicPosAuditLog> | undefined) ||
  mongoose.model<IMedicPosAuditLog>('MedicPosAuditLog', MedicPosAuditLogSchema);

export default MedicPosAuditLog;
