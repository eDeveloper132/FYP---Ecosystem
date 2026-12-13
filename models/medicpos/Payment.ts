import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type MedicPosPaymentMode = 'CASH' | 'UPI' | 'CARD';
export type MedicPosPaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

export interface IMedicPosPayment extends Document {
  bill: Types.ObjectId;
  paymentReference: string;
  mode: MedicPosPaymentMode;
  amount: number;
  status: MedicPosPaymentStatus;
  paymentDate: Date;
  createdAt: Date;
}

export const MedicPosPaymentSchema = new Schema<IMedicPosPayment>(
  {
    bill: {
      type: Schema.Types.ObjectId,
      ref: 'MedicPosBill',
      required: true,
      index: true,
    },
    paymentReference: {
      type: String,
      required: true,
      unique: true,
      index: true,
      maxlength: 100,
    },
    mode: {
      type: String,
      required: true,
      enum: ['CASH', 'UPI', 'CARD'],
    },
    amount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'],
    },
    paymentDate: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'medicpos_payments',
  }
);

export const MedicPosPayment: Model<IMedicPosPayment> =
  (mongoose.models.MedicPosPayment as Model<IMedicPosPayment> | undefined) ||
  mongoose.model<IMedicPosPayment>('MedicPosPayment', MedicPosPaymentSchema);

export default MedicPosPayment;
