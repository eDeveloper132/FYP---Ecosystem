import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type LeaveRequestStatus = 'pending' | 'approved' | 'rejected';

export interface ILeaveRequest extends Document {
  user_id: Types.ObjectId;
  leave_type_id: Types.ObjectId;
  start_date: Date;
  end_date: Date;
  total_days: number;
  reason: string;
  status: LeaveRequestStatus;
  approved_by?: Types.ObjectId | null;
  approved_at?: Date | null;
  rejection_reason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export const LeaveRequestSchema = new Schema<ILeaveRequest>(
  {
    user_id: {
      type: Schema.Types.ObjectId,
      ref: 'LeaveUser',
      required: true,
      index: true,
    },
    leave_type_id: {
      type: Schema.Types.ObjectId,
      ref: 'LeaveType',
      required: true,
      index: true,
    },
    start_date: {
      type: Date,
      required: true,
    },
    end_date: {
      type: Date,
      required: true,
    },
    total_days: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    approved_by: {
      type: Schema.Types.ObjectId,
      ref: 'LeaveUser',
      default: null,
    },
    approved_at: {
      type: Date,
      default: null,
    },
    rejection_reason: {
      type: String,
      default: null,
    },
  },
  { timestamps: true, collection: 'leave_requests' }
);

export const LeaveRequest: Model<ILeaveRequest> =
  (mongoose.models.LeaveRequest as Model<ILeaveRequest> | undefined) ||
  mongoose.model<ILeaveRequest>('LeaveRequest', LeaveRequestSchema);

export default LeaveRequest;
