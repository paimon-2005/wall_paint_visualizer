import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { baseSchemaOptions } from '../utils/modelOptions';

export const PATTERN_CATEGORIES = [
  'textile',
  'geometric',
  'floral',
  'stone',
  'wood',
  'brick',
  'abstract',
] as const;
export type PatternCategory = (typeof PATTERN_CATEGORIES)[number];

export interface IPattern {
  name: string;
  /** URL safe identifier, unique across the catalogue. */
  slug: string;
  category: PatternCategory;
  description?: string;
  /** Seamless tile image, either a path on this API (/static/...) or a full URL. */
  imageUrl: string;
  thumbnailUrl?: string;
  isActive: boolean;
  sortOrder: number;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const patternSchema = new Schema<IPattern>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 60 },
    category: { type: String, enum: PATTERN_CATEGORIES, default: 'textile', required: true },
    description: { type: String, trim: true, maxlength: 280 },
    imageUrl: { type: String, required: true, trim: true, maxlength: 500 },
    thumbnailUrl: { type: String, trim: true, maxlength: 500 },
    isActive: { type: Boolean, default: true, required: true },
    sortOrder: { type: Number, default: 0, min: 0, max: 9999 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  baseSchemaOptions<IPattern>(),
);

patternSchema.index({ slug: 1 }, { unique: true });
patternSchema.index({ createdAt: -1 });
patternSchema.index({ category: 1, name: 1 });
patternSchema.index({ isActive: 1, sortOrder: 1 });

export type PatternDocument = HydratedDocument<IPattern>;
export const Pattern = model<IPattern>('Pattern', patternSchema);
