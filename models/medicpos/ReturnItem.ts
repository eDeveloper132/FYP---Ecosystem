import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface IMedicPosReturnItem extends Document {
  returnEntity: Types.ObjectId;
  medicine: Types.ObjectId;
  batch: Types.ObjectId;
  batchNumber: string;
  quantity: number;
  refundAmount: number;
}

export const MedicPosReturnItemSchema = new Schema<IMedicPosReturnItem>(
  {
    returnEntity: {
      type: Schema.Types.ObjectId,
      ref: 'MedicPosReturn',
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
    refundAmount: {
      type: Number,
      required: true,
    },
  },
  { collection: 'medicpos_return_items' }
);

export const MedicPosReturnItem: Model<IMedicPosReturnItem> =
  (mongoose.models.MedicPosReturnItem as Model<IMedicPosReturnItem> | undefined) ||
  mongoose.model<IMedicPosReturnItem>('MedicPosReturnItem', MedicPosReturnItemSchema);

export default MedicPosReturnItem;
