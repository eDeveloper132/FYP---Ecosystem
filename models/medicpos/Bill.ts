import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type MedicPosBillPaymentStatus =
  | 'PENDING'
  | 'PAID'
  | 'PARTIALLY_PAID'
  | 'REFUNDED';

export interface IMedicPosBill extends Document {
  billNumber: string;
  billDate: Date;
  cashier: Types.ObjectId;
  customerName?: string;
  customerPhone?: string;
  subtotal: number;
  totalGst: number;
  totalAmount: number;
  paymentStatus: MedicPosBillPaymentStatus;
  cancelled: boolean;
  cancellationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export const MedicPosBillSchema = new Schema<IMedicPosBill>(
  {
    billNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
      maxlength: 50,
    },
    billDate: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    cashier: {
      type: Schema.Types.ObjectId,
      ref: 'MedicPosUser',
      required: true,
      index: true,
    },
    customerName: {
      type: String,
      maxlength: 200,
    },
    customerPhone: {
      type: String,
      maxlength: 20,
    },
    subtotal: {
      type: Number,
      required: true,
    },
    totalGst: {
      type: Number,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    paymentStatus: {
      type: String,
      required: true,
      enum: ['PENDING', 'PAID', 'PARTIALLY_PAID', 'REFUNDED'],
    },
    cancelled: {
      type: Boolean,
      required: true,
      default: false,
    },
    cancellationReason: {
      type: String,
    },
  },
  { timestamps: true, collection: 'medicpos_bills' }
);

export const MedicPosBill: Model<IMedicPosBill> =
  (mongoose.models.MedicPosBill as Model<IMedicPosBill> | undefined) ||
  mongoose.model<IMedicPosBill>('MedicPosBill', MedicPosBillSchema);

export default MedicPosBill;
