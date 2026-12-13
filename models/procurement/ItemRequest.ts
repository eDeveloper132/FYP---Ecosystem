import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IProcurementItemRequest extends Document {
  itemName: string;
}

export const ProcurementItemRequestSchema = new Schema<IProcurementItemRequest>(
  {
    itemName: {
      type: String,
      required: true,
    },
  },
  { collection: 'procurement_item_requests' }
);

export const ProcurementItemRequest: Model<IProcurementItemRequest> =
  (mongoose.models.ProcurementItemRequest as Model<IProcurementItemRequest> | undefined) ||
  mongoose.model<IProcurementItemRequest>(
    'ProcurementItemRequest',
    ProcurementItemRequestSchema
  );

export default ProcurementItemRequest;
