import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

export type Role = 'user' | 'admin';

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  favouriteColors: Types.ObjectId[];
  favouritePatterns: Types.ObjectId[];
  savedProjects: Types.ObjectId[];
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
    favouriteColors: [{ type: Schema.Types.ObjectId, ref: 'Color', default: [] }],
    favouritePatterns: [{ type: Schema.Types.ObjectId, ref: 'Pattern', default: [] }],
    savedProjects: [{ type: Schema.Types.ObjectId, ref: 'Project', default: [] }],
    lastLoginAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

// Supports the admin user list sorted by newest first.
userSchema.index({ createdAt: -1 });

export type UserDocument = HydratedDocument<IUser>;
export const User = model<IUser>('User', userSchema);
