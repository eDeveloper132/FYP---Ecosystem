import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface ILeaveType extends Document {
  name: string;
  days_allowed: number;
  description?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export const LeaveTypeSchema = new Schema<ILeaveType>(
  {
    name: {
      type: String,
      required: true,
      maxlength: 100,
      trim: true,
    },
    days_allowed: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
      default: null,
    },
  },
  { timestamps: true, collection: 'leave_types' }
);

export const LeaveType: Model<ILeaveType> =
  (mongoose.models.LeaveType as Model<ILeaveType> | undefined) ||
  mongoose.model<ILeaveType>('LeaveType', LeaveTypeSchema);

export default LeaveType;
