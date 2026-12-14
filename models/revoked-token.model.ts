import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IRevokedToken extends Document {
  tokenKey: string;
  scope?: string;
  expiresAt: Date;
  revokedAt: Date;
}

const revokedTokenSchema = new Schema<IRevokedToken>(
  {
    tokenKey: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    scope: {
      type: String,
      required: false
    },
    expiresAt: {
      type: Date,
      required: true
    },
    revokedAt: {
      type: Date,
      default: () => new Date()
    }
  },
  {
    collection: 'revoked_tokens',
    versionKey: false
  }
);

// MongoDB TTL index: automatically purges revoked token records once expired
revokedTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RevokedTokenModel: Model<IRevokedToken> =
  (mongoose.models.RevokedToken as Model<IRevokedToken> | undefined) ||
  mongoose.model<IRevokedToken>('RevokedToken', revokedTokenSchema);
