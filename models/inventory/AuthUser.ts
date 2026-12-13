import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type InventoryUserType = 'CLIENT' | 'WORKER' | 'SUPERADMIN';

export interface IInventoryAuthUser extends Document {
  username: string;
  email?: string;
  password: string;
  first_name: string;
  last_name: string;
  phone: string;
  identification_number: string;
  user_type: InventoryUserType;
  client?: Types.ObjectId | null;
  business?: Types.ObjectId | null;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  last_login?: Date | null;
  date_joined: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const InventoryAuthUserSchema = new Schema<IInventoryAuthUser>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    first_name: {
      type: String,
      required: true,
      maxlength: 30,
    },
    last_name: {
      type: String,
      required: true,
      maxlength: 30,
    },
    phone: {
      type: String,
      required: true,
      maxlength: 15,
    },
    identification_number: {
      type: String,
      required: true,
      unique: true,
      index: true,
      maxlength: 20,
    },
    user_type: {
      type: String,
      enum: ['CLIENT', 'WORKER', 'SUPERADMIN'],
      default: 'CLIENT',
    },
    client: {
      type: Schema.Types.ObjectId,
      ref: 'InventoryAuthUser',
      default: null,
    },
    business: {
      type: Schema.Types.ObjectId,
      ref: 'InventoryBusiness',
      default: null,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
    is_staff: {
      type: Boolean,
      default: false,
    },
    is_superuser: {
      type: Boolean,
      default: false,
    },
    last_login: {
      type: Date,
      default: null,
    },
    date_joined: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true, collection: 'inventory_auth_users' }
);

export const InventoryAuthUser: Model<IInventoryAuthUser> =
  (mongoose.models.InventoryAuthUser as Model<IInventoryAuthUser> | undefined) ||
  mongoose.model<IInventoryAuthUser>('InventoryAuthUser', InventoryAuthUserSchema);

export default InventoryAuthUser;
