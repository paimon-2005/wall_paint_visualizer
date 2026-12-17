import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { COLOR_FINISHES, type ColorFinish } from './Color';
import { baseSchemaOptions } from '../utils/modelOptions';
import type { ImageFormat } from '../utils/imageMeta';

export const BLEND_MODES = ['multiply', 'overlay'] as const;
export type BlendMode = (typeof BLEND_MODES)[number];

export const WALL_TOOLS = ['brush', 'polygon'] as const;
export type WallTool = (typeof WALL_TOOLS)[number];

export interface WallPoint {
  /** Normalised to the image, 0..1, so one project renders at any size. */
  x: number;
  y: number;
}

export interface WallSelection {
  tool: WallTool;
  points: WallPoint[];
  /** Brush radius as a fraction of the image width. Brush strokes only. */
  brushSize?: number;
  /** Per-wall paint. A missing field falls back to the project paint settings. */
  colorId?: string | null;
  patternId?: string | null;
  blendMode?: BlendMode;
  opacity?: number;
  patternOpacity?: number;
  finish?: ColorFinish;
}

export interface ProjectImage {
  url: string;
  width: number;
  height: number;
  mimeType: string;
  sizeBytes: number;
  format: ImageFormat;
}

export interface IProject {
  user: Types.ObjectId;
  name: string;
  image: ProjectImage;
  walls: WallSelection[];
  colorId?: Types.ObjectId | null;
  patternId?: Types.ObjectId | null;
  finish: ColorFinish;
  /** 0..1, how strong the paint shows over the photo. */
  opacity: number;
  /** 0..1, how strong the pattern overlay shows on top of the paint colour. */
  patternOpacity: number;
  blendMode: BlendMode;
  createdAt: Date;
  updatedAt: Date;
}

const pointSchema = new Schema<WallPoint>(
  {
    x: { type: Number, required: true, min: 0, max: 1 },
    y: { type: Number, required: true, min: 0, max: 1 },
  },
  { _id: false },
);

const wallSchema = new Schema<WallSelection>(
  {
    tool: { type: String, enum: WALL_TOOLS, required: true },
    points: { type: [pointSchema], required: true },
    brushSize: { type: Number, min: 0.002, max: 0.4 },
    colorId: { type: String },
    patternId: { type: String },
    blendMode: { type: String, enum: BLEND_MODES },
    opacity: { type: Number, min: 0, max: 1 },
    patternOpacity: { type: Number, min: 0, max: 1 },
    finish: { type: String, enum: COLOR_FINISHES },
  },
  { _id: false },
);

const imageSchema = new Schema<ProjectImage>(
  {
    url: { type: String, required: true, maxlength: 500 },
    width: { type: Number, required: true, min: 1 },
    height: { type: Number, required: true, min: 1 },
    mimeType: { type: String, required: true, maxlength: 40 },
    sizeBytes: { type: Number, required: true, min: 1 },
    format: { type: String, enum: ['jpeg', 'png'], required: true },
  },
  { _id: false },
);

const projectSchema = new Schema<IProject>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    image: { type: imageSchema, required: true },
    walls: { type: [wallSchema], default: [] },
    colorId: { type: Schema.Types.ObjectId, ref: 'Color', default: null },
    patternId: { type: Schema.Types.ObjectId, ref: 'Pattern', default: null },
    finish: { type: String, enum: COLOR_FINISHES, default: 'matte' },
    opacity: { type: Number, default: 0.85, min: 0, max: 1 },
    patternOpacity: { type: Number, default: 0.85, min: 0, max: 1 },
    blendMode: { type: String, enum: BLEND_MODES, default: 'multiply' },
  },
  baseSchemaOptions<IProject>(),
);

// The project list is always "mine, newest first".
projectSchema.index({ user: 1, createdAt: -1 });
// Used to decide whether an uploaded image can be removed with its last project.
projectSchema.index({ 'image.url': 1 });

export type ProjectDocument = HydratedDocument<IProject>;
export const Project = model<IProject>('Project', projectSchema);
