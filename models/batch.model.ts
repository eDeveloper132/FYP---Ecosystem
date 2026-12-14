import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface IStockBarcode {
  _id: Types.ObjectId;
  barcode: string;
  sold: boolean;
  soldAt?: Date | null;
  createdAt: Date;
}

export interface IBatch extends Document {
  medicineId: Types.ObjectId;
  batchNumber: string;
  expiryDate: Date;
  purchasePrice: number;
  sellingPrice: number;
  quantityAvailable: number;
  barcodes: IStockBarcode[];
  createdAt: Date;
  updatedAt: Date;
}

const stockBarcodeSchema = new Schema<IStockBarcode>(
  {
    barcode: { type: String, required: true, trim: true },
    sold: { type: Boolean, default: false },
    soldAt: { type: Date, default: null },
    createdAt: { type: Date, default: () => new Date() }
  },
  { _id: true }
);

const batchSchema = new Schema<IBatch>(
  {
    medicineId: {
      type: Schema.Types.ObjectId,
      ref: 'MedicPOSMedicine',
      required: true,
      index: true
    },
    batchNumber: {
      type: String,
      required: true,
      trim: true
    },
    expiryDate: {
      type: Date,
      required: true,
      index: true
    },
    purchasePrice: {
      type: Number,
      required: true,
      min: 0
    },
    sellingPrice: {
      type: Number,
      required: true,
      min: 0
    },
    quantityAvailable: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    barcodes: {
      type: [stockBarcodeSchema],
      default: []
    }
  },
  { timestamps: true }
);

batchSchema.index({ medicineId: 1, batchNumber: 1 }, { unique: true });

export const BatchModel: Model<IBatch> =
  (mongoose.models.MedicPOSBatch as Model<IBatch> | undefined) ||
  mongoose.model<IBatch>('MedicPOSBatch', batchSchema, 'medicpos_batches');
