import mongoose, { Schema, type Document, type Model } from 'mongoose';
import { MEDICINE_STATUSES, type MedicineStatus } from '../types/medicpos.types.js';

export interface IMedicine extends Document {
  name: string;
  manufacturer: string;
  category?: string | null | undefined;
  barcode?: string | null | undefined;
  hsnCode: string;
  gstPercentage: number;
  prescriptionRequired: boolean;
  status: MedicineStatus;
  createdAt: Date;
  updatedAt: Date;
}

const medicineSchema = new Schema<IMedicine>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    manufacturer: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      trim: true,
      default: null
    },
    barcode: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      default: undefined
    },
    hsnCode: {
      type: String,
      required: true,
      trim: true
    },
    gstPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 0
    },
    prescriptionRequired: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: MEDICINE_STATUSES,
      default: 'ACTIVE'
    }
  },
  { timestamps: true }
);

export const MedicineModel: Model<IMedicine> =
  (mongoose.models.MedicPOSMedicine as Model<IMedicine> | undefined) ||
  mongoose.model<IMedicine>('MedicPOSMedicine', medicineSchema, 'medicpos_medicines');
