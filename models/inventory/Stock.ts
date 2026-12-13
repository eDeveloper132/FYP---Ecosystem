import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface IInventoryStock extends Document {
  item: Types.ObjectId;
  quantity: number;
  business: Types.ObjectId;
  created_on: Date;
  updated_on: Date;
}

export const InventoryStockSchema = new Schema<IInventoryStock>(
  {
    item: {
      type: Schema.Types.ObjectId,
      ref: 'InventoryItem',
      required: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: true,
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
    collection: 'inventory_stocks',
  }
);

export const InventoryStock: Model<IInventoryStock> =
  (mongoose.models.InventoryStock as Model<IInventoryStock> | undefined) ||
  mongoose.model<IInventoryStock>('InventoryStock', InventoryStockSchema);

export default InventoryStock;
