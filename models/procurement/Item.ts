import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IProcurementItem extends Document {
  itemName: string;
  supplierName: string;
  price: number;
}

export const ProcurementItemSchema = new Schema<IProcurementItem>(
  {
    itemName: {
      type: String,
      required: true,
    },
    supplierName: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
  },
  { collection: 'procurement_items' }
);

export const ProcurementItem: Model<IProcurementItem> =
  (mongoose.models.ProcurementItem as Model<IProcurementItem> | undefined) ||
  mongoose.model<IProcurementItem>('ProcurementItem', ProcurementItemSchema);

export default ProcurementItem;
