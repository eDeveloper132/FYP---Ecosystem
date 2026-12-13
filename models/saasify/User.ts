import mongoose, { Schema, type Document, type Model } from 'mongoose';
import bcrypt from 'bcryptjs';

export type SaasifyUserRole = 'admin' | 'manager' | 'user';

export interface ISaasifyUser extends Document {
  email: string;
  password: string;
  name: string;
  role: SaasifyUserRole;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

export const SaasifyUserSchema = new Schema<ISaasifyUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true },
    name: { type: String, required: true },
    role: {
      type: String,
      enum: ['admin', 'manager', 'user'],
      default: 'user',
      index: true,
    },
  },
  { timestamps: true, collection: 'saasify_users' }
);

SaasifyUserSchema.pre('save', async function (this: ISaasifyUser) {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

SaasifyUserSchema.methods.comparePassword = function (
  this: ISaasifyUser,
  candidate: string
): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

export const SaasifyUser: Model<ISaasifyUser> =
  (mongoose.models.SaasifyUser as Model<ISaasifyUser> | undefined) ||
  mongoose.model<ISaasifyUser>('SaasifyUser', SaasifyUserSchema);

export { SaasifyUser as User };
export type { ISaasifyUser as IUser, SaasifyUserRole as UserRole };
