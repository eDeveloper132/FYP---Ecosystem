import mongoose, { Schema, type Document, type Model } from 'mongoose';

export type MedicPosMedicineStatus = 'ACTIVE' | 'DISCONTINUED';

export interface IMedicPosMedicine extends Document {
  name: string;
  manufacturer: string;
  category?: string;
  barcode?: string;
  hsnCode: string;
  gstPercentage: number;
  prescriptionRequired: boolean;
  status: MedicPosMedicineStatus;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export const MedicPosMedicineSchema = new Schema<IMedicPosMedicine>(
  {
    name: {
      type: String,
      required: true,
      index: true,
      maxlength: 200,
    },
    manufacturer: {
      type: String,
      required: true,
      maxlength: 200,
    },
    category: {
      type: String,
      maxlength: 100,
    },
    barcode: {
      type: String,
      index: true,
      maxlength: 50,
    },
    hsnCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
      maxlength: 20,
    },
    gstPercentage: {
      type: Number,
      required: true,
    },
    prescriptionRequired: {
      type: Boolean,
      required: true,
      default: false,
    },
    status: {
      type: String,
      required: true,
      enum: ['ACTIVE', 'DISCONTINUED'],
      default: 'ACTIVE',
      index: true,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
    versionKey: 'version',
    collection: 'medicpos_medicines',
  }
);

export const MedicPosMedicine: Model<IMedicPosMedicine> =
  (mongoose.models.MedicPosMedicine as Model<IMedicPosMedicine> | undefined) ||
  mongoose.model<IMedicPosMedicine>('MedicPosMedicine', MedicPosMedicineSchema);

export default MedicPosMedicine;
