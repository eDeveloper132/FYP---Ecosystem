import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IProcurementEmployee extends Document {
  firstname: string;
  lastname: string;
}

export const ProcurementEmployeeSchema = new Schema<IProcurementEmployee>(
  {
    firstname: {
      type: String,
      required: true,
    },
    lastname: {
      type: String,
      required: true,
    },
  },
  { collection: 'procurement_employees' }
);

export const ProcurementEmployee: Model<IProcurementEmployee> =
  (mongoose.models.ProcurementEmployee as Model<IProcurementEmployee> | undefined) ||
  mongoose.model<IProcurementEmployee>('ProcurementEmployee', ProcurementEmployeeSchema);

export default ProcurementEmployee;
