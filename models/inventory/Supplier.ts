import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IInventorySupplier extends Document {
  name: string;
  phone_number: string;
  email: string;
  created_on: Date;
  updated_on: Date;
}

export const InventorySupplierSchema = new Schema<IInventorySupplier>(
  {
    name: {
      type: String,
      required: true,
      maxlength: 40,
    },
    phone_number: {
      type: String,
      required: true,
      maxlength: 40,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: 'created_on', updatedAt: 'updated_on' },
    collection: 'inventory_suppliers',
  }
);

export const InventorySupplier: Model<IInventorySupplier> =
  (mongoose.models.InventorySupplier as Model<IInventorySupplier> | undefined) ||
  mongoose.model<IInventorySupplier>('InventorySupplier', InventorySupplierSchema);

export default InventorySupplier;
