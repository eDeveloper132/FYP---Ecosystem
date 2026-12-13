import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface IInventoryBusiness extends Document {
  name: string;
  owner: Types.ObjectId;
  created_on: Date;
  updated_on: Date;
}

export const InventoryBusinessSchema = new Schema<IInventoryBusiness>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      index: true,
      maxlength: 100,
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'InventoryAuthUser',
      required: true,
      index: true,
    },
  },
  {
    timestamps: { createdAt: 'created_on', updatedAt: 'updated_on' },
    collection: 'inventory_businesses',
  }
);

export const InventoryBusiness: Model<IInventoryBusiness> =
  (mongoose.models.InventoryBusiness as Model<IInventoryBusiness> | undefined) ||
  mongoose.model<IInventoryBusiness>('InventoryBusiness', InventoryBusinessSchema);

export default InventoryBusiness;
