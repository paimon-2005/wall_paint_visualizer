import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { baseSchemaOptions } from '../utils/modelOptions';

export const COLOR_CATEGORIES = ['neutral', 'warm', 'cool'] as const;
export type ColorCategory = (typeof COLOR_CATEGORIES)[number];

export const COLOR_FINISHES = ['matte', 'satin', 'gloss', 'metallic'] as const;
export type ColorFinish = (typeof COLOR_FINISHES)[number];

export interface IColor {
  name: string;
  /** Always stored as an uppercase #RRGGBB value, which the canvas can use directly. */
  hex: string;
  category: ColorCategory;
  finish: ColorFinish;
  code?: string;
  description?: string;
  isActive: boolean;
  sortOrder: number;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const colorSchema = new Schema<IColor>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    hex: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      match: [/^#[0-9A-F]{6}$/, 'Hex colour must look like #A1B2C3'],
    },
    category: { type: String, enum: COLOR_CATEGORIES, default: 'neutral', required: true },
    finish: { type: String, enum: COLOR_FINISHES, default: 'matte', required: true },
    code: { type: String, trim: true, maxlength: 20 },
    description: { type: String, trim: true, maxlength: 280 },
    isActive: { type: Boolean, default: true, required: true },
    sortOrder: { type: Number, default: 0, min: 0, max: 9999 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  baseSchemaOptions<IColor>(),
);

// The admin list is sorted by name, filtered by category and finish, and hides inactive rows.
colorSchema.index({ createdAt: -1 });
colorSchema.index({ category: 1, name: 1 });
colorSchema.index({ isActive: 1, sortOrder: 1 });
// A paint catalogue must not hold the same colour name twice.
colorSchema.index({ name: 1 }, { unique: true });

export type ColorDocument = HydratedDocument<IColor>;
export const Color = model<IColor>('Color', colorSchema);
