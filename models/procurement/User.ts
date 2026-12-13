import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IProcurementRoles {
  User?: number;
  Editor?: number;
  Admin?: number;
  Company?: number;
  Supplier?: number;
  Employee?: number;
}

export interface IProcurementUser extends Document {
  username: string;
  companyname: string;
  roles: IProcurementRoles;
  password: string;
  refreshToken?: string;
}

export const ProcurementUserSchema = new Schema<IProcurementUser>(
  {
    username: {
      type: String,
      required: true,
    },
    companyname: {
      type: String,
      required: true,
    },
    roles: {
      User: {
        type: Number,
        default: 2001,
      },
      Editor: Number,
      Admin: Number,
      Company: Number,
      Supplier: Number,
      Employee: Number,
    },
    password: {
      type: String,
      required: true,
    },
    refreshToken: String,
  },
  { collection: 'procurement_users' }
);

export const ProcurementUser: Model<IProcurementUser> =
  (mongoose.models.ProcurementUser as Model<IProcurementUser> | undefined) ||
  mongoose.model<IProcurementUser>('ProcurementUser', ProcurementUserSchema);

export default ProcurementUser;
