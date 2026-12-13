import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface IMedicPosBillItem extends Document {
  bill: Types.ObjectId;
  medicine: Types.ObjectId;
  batch: Types.ObjectId;
  batchNumber: string;
  quantity: number;
  unitPrice: number;
  gstPercentage: number;
  gstAmount: number;
  totalAmount: number;
}

export const MedicPosBillItemSchema = new Schema<IMedicPosBillItem>(
  {
    bill: {
      type: Schema.Types.ObjectId,
      ref: 'MedicPosBill',
      required: true,
      index: true,
    },
    medicine: {
      type: Schema.Types.ObjectId,
      ref: 'MedicPosMedicine',
      required: true,
    },
    batch: {
      type: Schema.Types.ObjectId,
      ref: 'MedicPosBatch',
      required: true,
      index: true,
    },
    batchNumber: {
      type: String,
      required: true,
      maxlength: 50,
    },
    quantity: {
      type: Number,
      required: true,
    },
    unitPrice: {
      type: Number,
      required: true,
    },
    gstPercentage: {
      type: Number,
      required: true,
    },
    gstAmount: {
      type: Number,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
  },
  { collection: 'medicpos_bill_items' }
);

export const MedicPosBillItem: Model<IMedicPosBillItem> =
  (mongoose.models.MedicPosBillItem as Model<IMedicPosBillItem> | undefined) ||
  mongoose.model<IMedicPosBillItem>('MedicPosBillItem', MedicPosBillItemSchema);

export default MedicPosBillItem;
