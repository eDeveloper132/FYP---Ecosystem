import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IProcurementPurchasedItem extends Document {
  itemName: string;
  supplierName: string;
  price: number;
  quantity: number;
  companyName: string;
  buyerName: string;
  purchaseApproved: boolean;
}

export const ProcurementPurchasedItemSchema = new Schema<IProcurementPurchasedItem>(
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
    quantity: {
      type: Number,
      required: true,
    },
    companyName: {
      type: String,
      required: true,
    },
    buyerName: {
      type: String,
      required: true,
    },
    purchaseApproved: {
      type: Boolean,
      required: true,
    },
  },
  { collection: 'procurement_purchased_items' }
);

export const ProcurementPurchasedItem: Model<IProcurementPurchasedItem> =
  (mongoose.models.ProcurementPurchasedItem as Model<IProcurementPurchasedItem> | undefined) ||
  mongoose.model<IProcurementPurchasedItem>(
    'ProcurementPurchasedItem',
    ProcurementPurchasedItemSchema
  );

export default ProcurementPurchasedItem;
