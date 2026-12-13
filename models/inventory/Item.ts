import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface IInventoryItem extends Document {
  name: string;
  price: number;
  description: string;
  category: Types.ObjectId;
  business: Types.ObjectId;
  created_on: Date;
  updated_on: Date;
}

export const InventoryItemSchema = new Schema<IInventoryItem>(
  {
    name: {
      type: String,
      required: true,
      maxlength: 40,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    description: {
      type: String,
      required: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'InventoryCategory',
      required: true,
      index: true,
    },
    business: {
      type: Schema.Types.ObjectId,
      ref: 'InventoryBusiness',
      required: true,
      index: true,
    },
  },
  {
    timestamps: { createdAt: 'created_on', updatedAt: 'updated_on' },
    collection: 'inventory_items',
  }
);

export const InventoryItem: Model<IInventoryItem> =
  (mongoose.models.InventoryItem as Model<IInventoryItem> | undefined) ||
  mongoose.model<IInventoryItem>('InventoryItem', InventoryItemSchema);

export default InventoryItem;
