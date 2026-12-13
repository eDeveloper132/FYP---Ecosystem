import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type InventoryTransactionType = 'purchase' | 'sale';

export interface IInventoryTransaction extends Document {
  transaction_type: InventoryTransactionType;
  item: Types.ObjectId;
  quantity: number;
  totalPrice: number;
  date: Date;
  created_on: Date;
  updated_on: Date;
}

export const InventoryTransactionSchema = new Schema<IInventoryTransaction>(
  {
    transaction_type: {
      type: String,
      enum: ['purchase', 'sale'],
      required: true,
    },
    item: {
      type: Schema.Types.ObjectId,
      ref: 'InventoryItem',
      required: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    date: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: { createdAt: 'created_on', updatedAt: 'updated_on' },
    collection: 'inventory_transactions',
  }
);

export const InventoryTransaction: Model<IInventoryTransaction> =
  (mongoose.models.InventoryTransaction as Model<IInventoryTransaction> | undefined) ||
  mongoose.model<IInventoryTransaction>('InventoryTransaction', InventoryTransactionSchema);

export default InventoryTransaction;
