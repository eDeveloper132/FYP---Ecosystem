import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface IMedicPosBatch extends Document {
  medicine: Types.ObjectId;
  batchNumber: string;
  expiryDate: Date;
  purchasePrice: number;
  sellingPrice: number;
  quantityAvailable: number;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  isExpired(): boolean;
  hasStock(quantity: number): boolean;
}

export const MedicPosBatchSchema = new Schema<IMedicPosBatch>(
  {
    medicine: {
      type: Schema.Types.ObjectId,
      ref: 'MedicPosMedicine',
      required: true,
      index: true,
    },
    batchNumber: {
      type: String,
      required: true,
      index: true,
      maxlength: 50,
    },
    expiryDate: {
      type: Date,
      required: true,
      index: true,
    },
    purchasePrice: {
      type: Number,
      required: true,
    },
    sellingPrice: {
      type: Number,
      required: true,
    },
    quantityAvailable: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
    versionKey: 'version',
    collection: 'medicpos_batches',
  }
);

MedicPosBatchSchema.index({ medicine: 1, expiryDate: 1 });

MedicPosBatchSchema.methods.isExpired = function (this: IMedicPosBatch): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return this.expiryDate < today;
};

MedicPosBatchSchema.methods.hasStock = function (
  this: IMedicPosBatch,
  quantity: number
): boolean {
  return this.quantityAvailable >= quantity;
};

export const MedicPosBatch: Model<IMedicPosBatch> =
  (mongoose.models.MedicPosBatch as Model<IMedicPosBatch> | undefined) ||
  mongoose.model<IMedicPosBatch>('MedicPosBatch', MedicPosBatchSchema);

export default MedicPosBatch;
