import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type MedicPosReturnType = 'FULL' | 'PARTIAL';

export interface IMedicPosReturn extends Document {
  returnNumber: string;
  originalBill: Types.ObjectId;
  processedBy: Types.ObjectId;
  returnDate: Date;
  refundAmount: number;
  reason: string;
  returnType: MedicPosReturnType;
  createdAt: Date;
}

export const MedicPosReturnSchema = new Schema<IMedicPosReturn>(
  {
    returnNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
      maxlength: 50,
    },
    originalBill: {
      type: Schema.Types.ObjectId,
      ref: 'MedicPosBill',
      required: true,
      index: true,
    },
    processedBy: {
      type: Schema.Types.ObjectId,
      ref: 'MedicPosUser',
      required: true,
    },
    returnDate: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    refundAmount: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      maxlength: 500,
    },
    returnType: {
      type: String,
      required: true,
      enum: ['FULL', 'PARTIAL'],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'medicpos_returns',
  }
);

export const MedicPosReturn: Model<IMedicPosReturn> =
  (mongoose.models.MedicPosReturn as Model<IMedicPosReturn> | undefined) ||
  mongoose.model<IMedicPosReturn>('MedicPosReturn', MedicPosReturnSchema);

export default MedicPosReturn;
