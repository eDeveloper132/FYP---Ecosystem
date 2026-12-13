import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface IInventoryCategory extends Document {
  name: string;
  description: string;
  business: Types.ObjectId;
  created_on: Date;
  updated_on: Date;
}

export const InventoryCategorySchema = new Schema<IInventoryCategory>(
  {
    name: {
      type: String,
      required: true,
      maxlength: 40,
    },
    description: {
      type: String,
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
    collection: 'inventory_categories',
  }
);

export const InventoryCategory: Model<IInventoryCategory> =
  (mongoose.models.InventoryCategory as Model<IInventoryCategory> | undefined) ||
  mongoose.model<IInventoryCategory>('InventoryCategory', InventoryCategorySchema);

export default InventoryCategory;
