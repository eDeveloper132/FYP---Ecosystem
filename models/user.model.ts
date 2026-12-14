import mongoose, { Schema, type Document, type Model } from 'mongoose';
import { USER_ROLES, type UserRole } from '../types/medicpos.types.js';

export interface IUser extends Document {
  username: string;
  password: string;
  email: string;
  fullName: string;
  role: UserRole;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 60
    },
    password: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    fullName: {
      type: String,
      required: true,
      trim: true
    },
    role: {
      type: String,
      enum: USER_ROLES,
      required: true,
      default: 'CASHIER'
    },
    active: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export const UserModel: Model<IUser> =
  (mongoose.models.MedicPOSUser as Model<IUser> | undefined) ||
  mongoose.model<IUser>('MedicPOSUser', userSchema, 'medicpos_users');
