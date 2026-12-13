import mongoose, { Schema, type Document, type Model } from 'mongoose';

export type LeaveUserRole = 'admin' | 'employee';

export interface ILeaveUser extends Document {
  name: string;
  email: string;
  email_verified_at?: Date | null;
  password: string;
  role: LeaveUserRole;
  department?: string | null;
  phone?: string | null;
  remember_token?: string | null;
  createdAt: Date;
  updatedAt: Date;
  isAdmin(): boolean;
  isEmployee(): boolean;
}

export const LeaveUserSchema = new Schema<ILeaveUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
    },
    email_verified_at: {
      type: Date,
      default: null,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['admin', 'employee'],
      default: 'employee',
    },
    department: {
      type: String,
      default: null,
    },
    phone: {
      type: String,
      maxlength: 20,
      default: null,
    },
    remember_token: {
      type: String,
      default: null,
    },
  },
  { timestamps: true, collection: 'leave_users' }
);

LeaveUserSchema.methods.isAdmin = function (this: ILeaveUser): boolean {
  return this.role === 'admin';
};

LeaveUserSchema.methods.isEmployee = function (this: ILeaveUser): boolean {
  return this.role === 'employee';
};

export const LeaveUser: Model<ILeaveUser> =
  (mongoose.models.LeaveUser as Model<ILeaveUser> | undefined) ||
  mongoose.model<ILeaveUser>('LeaveUser', LeaveUserSchema);

export default LeaveUser;
