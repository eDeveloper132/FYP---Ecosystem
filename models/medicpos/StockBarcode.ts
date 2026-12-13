import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface IMedicPosStockBarcode extends Document {
  batch: Types.ObjectId;
  barcode: string;
  sold: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const MedicPosStockBarcodeSchema = new Schema<IMedicPosStockBarcode>(
  {
    batch: {
      type: Schema.Types.ObjectId,
      ref: 'MedicPosBatch',
      required: true,
      index: true,
    },
    barcode: {
      type: String,
      required: true,
      unique: true,
      index: true,
      maxlength: 100,
    },
    sold: {
      type: Boolean,
      required: true,
      default: false,
      index: true,
    },
  },
  { timestamps: true, collection: 'medicpos_stock_barcodes' }
);

export const MedicPosStockBarcode: Model<IMedicPosStockBarcode> =
  (mongoose.models.MedicPosStockBarcode as Model<IMedicPosStockBarcode> | undefined) ||
  mongoose.model<IMedicPosStockBarcode>('MedicPosStockBarcode', MedicPosStockBarcodeSchema);

export default MedicPosStockBarcode;
