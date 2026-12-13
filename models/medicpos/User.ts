import mongoose, { Schema, type Document, type Model } from 'mongoose';

export type MedicPosUserRole =
  | 'ADMIN'
  | 'CASHIER'
  | 'STOCK_MONITOR'
  | 'STOCK_KEEPER'
  | 'CUSTOMER_SUPPORT'
  | 'ANALYST'
  | 'MANAGER';

export interface IMedicPosUser extends Document {
  username: string;
  password: string;
  email: string;
  fullName: string;
  role: MedicPosUserRole;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const MedicPosUserSchema = new Schema<IMedicPosUser>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      index: true,
      maxlength: 50,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
      maxlength: 100,
    },
    fullName: {
      type: String,
      required: true,
      maxlength: 100,
    },
    role: {
      type: String,
      required: true,
      enum: [
        'ADMIN',
        'CASHIER',
        'STOCK_MONITOR',
        'STOCK_KEEPER',
        'CUSTOMER_SUPPORT',
        'ANALYST',
        'MANAGER',
      ],
    },
    active: {
      type: Boolean,
      required: true,
      default: true,
    },
  },
  { timestamps: true, collection: 'medicpos_users' }
);

export const MedicPosUser: Model<IMedicPosUser> =
  (mongoose.models.MedicPosUser as Model<IMedicPosUser> | undefined) ||
  mongoose.model<IMedicPosUser>('MedicPosUser', MedicPosUserSchema);

export default MedicPosUser;
