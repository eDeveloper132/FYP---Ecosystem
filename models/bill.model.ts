import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import {
  PAYMENT_MODES,
  PAYMENT_STATUSES,
  type PaymentMode,
  type PaymentStatus
} from '../types/medicpos.types.js';

export interface IBillItem {
  _id: Types.ObjectId;
  medicineId: Types.ObjectId;
  medicineName: string;
  hsnCode: string;
  batchId: Types.ObjectId;
  batchNumber: string;
  quantity: number;
  unitPrice: number;
  gstPercentage: number;
  gstAmount: number;
  totalAmount: number;
}

export interface IPayment {
  _id: Types.ObjectId;
  paymentReference: string;
  mode: PaymentMode;
  amount: number;
  cashProvided?: number | null;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  paymentDate: Date;
}

export interface IBill extends Document {
  billNumber: string;
  billDate: Date;
  cashierId: Types.ObjectId;
  cashierName: string;
  customerName?: string | null;
  customerPhone?: string | null;
  items: IBillItem[];
  payments: IPayment[];
  subtotal: number;
  totalGst: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  cancelled: boolean;
  cancelReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const billItemSchema = new Schema<IBillItem>(
  {
    medicineId: { type: Schema.Types.ObjectId, ref: 'MedicPOSMedicine', required: true },
    medicineName: { type: String, required: true },
    hsnCode: { type: String, required: true },
    batchId: { type: Schema.Types.ObjectId, ref: 'MedicPOSBatch', required: true },
    batchNumber: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    gstPercentage: { type: Number, required: true, min: 0 },
    gstAmount: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 }
  },
  { _id: true }
);

const paymentSchema = new Schema<IPayment>(
  {
    paymentReference: { type: String, required: true },
    mode: { type: String, enum: PAYMENT_MODES, required: true },
    amount: { type: Number, required: true, min: 0.01 },
    cashProvided: { type: Number, default: null },
    status: {
      type: String,
      enum: ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'],
      default: 'COMPLETED'
    },
    paymentDate: { type: Date, default: () => new Date() }
  },
  { _id: true }
);

const billSchema = new Schema<IBill>(
  {
    billNumber: { type: String, required: true, unique: true, index: true },
    billDate: { type: Date, default: () => new Date(), index: true },
    cashierId: { type: Schema.Types.ObjectId, ref: 'MedicPOSUser', required: true, index: true },
    cashierName: { type: String, required: true },
    customerName: { type: String, trim: true, default: null },
    customerPhone: { type: String, trim: true, default: null },
    items: { type: [billItemSchema], required: true },
    payments: { type: [paymentSchema], default: [] },
    subtotal: { type: Number, required: true, min: 0 },
    totalGst: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'PENDING' },
    cancelled: { type: Boolean, default: false },
    cancelReason: { type: String, default: null }
  },
  { timestamps: true }
);

export const BillModel: Model<IBill> =
  (mongoose.models.MedicPOSBill as Model<IBill> | undefined) ||
  mongoose.model<IBill>('MedicPOSBill', billSchema, 'medicpos_bills');
