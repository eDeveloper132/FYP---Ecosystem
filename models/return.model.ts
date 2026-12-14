import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import { RETURN_TYPES, type ReturnType } from '../types/medicpos.types.js';

export interface IReturnItem {
  _id: Types.ObjectId;
  billItemId: Types.ObjectId;
  medicineId: Types.ObjectId;
  medicineName: string;
  batchId: Types.ObjectId;
  batchNumber: string;
  quantity: number;
  refundAmount: number;
}

export interface IReturn extends Document {
  returnNumber: string;
  originalBillId: Types.ObjectId;
  billNumber: string;
  processedById: Types.ObjectId;
  processedByName: string;
  returnDate: Date;
  refundAmount: number;
  reason: string;
  returnType: ReturnType;
  items: IReturnItem[];
  createdAt: Date;
  updatedAt: Date;
}

const returnItemSchema = new Schema<IReturnItem>(
  {
    billItemId: { type: Schema.Types.ObjectId, required: true },
    medicineId: { type: Schema.Types.ObjectId, ref: 'MedicPOSMedicine', required: true },
    medicineName: { type: String, required: true },
    batchId: { type: Schema.Types.ObjectId, ref: 'MedicPOSBatch', required: true },
    batchNumber: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    refundAmount: { type: Number, required: true, min: 0 }
  },
  { _id: true }
);

const returnSchema = new Schema<IReturn>(
  {
    returnNumber: { type: String, required: true, unique: true, index: true },
    originalBillId: { type: Schema.Types.ObjectId, ref: 'MedicPOSBill', required: true, index: true },
    billNumber: { type: String, required: true },
    processedById: { type: Schema.Types.ObjectId, ref: 'MedicPOSUser', required: true },
    processedByName: { type: String, required: true },
    returnDate: { type: Date, default: () => new Date(), index: true },
    refundAmount: { type: Number, required: true, min: 0 },
    reason: { type: String, required: true, trim: true },
    returnType: { type: String, enum: RETURN_TYPES, required: true },
    items: { type: [returnItemSchema], required: true }
  },
  { timestamps: true }
);

export const ReturnModel: Model<IReturn> =
  (mongoose.models.MedicPOSReturn as Model<IReturn> | undefined) ||
  mongoose.model<IReturn>('MedicPOSReturn', returnSchema, 'medicpos_returns');
