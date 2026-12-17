import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

export interface IRefreshToken {
  userId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const refreshTokenSchema = new Schema<IRefreshToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    // TTL index: MongoDB deletes the row when the date passes.
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: true },
);

export type RefreshTokenDocument = HydratedDocument<IRefreshToken>;
export const RefreshToken = model<IRefreshToken>('RefreshToken', refreshTokenSchema);
