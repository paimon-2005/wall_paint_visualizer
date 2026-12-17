import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { baseSchemaOptions } from '../utils/modelOptions';

export interface ISetting {
  key: string;
  /**
   * Mixed on purpose: each key has its own Zod schema in the settings module,
   * so the shape is enforced there instead of in the model.
   */
  value: unknown;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const settingSchema = new Schema<ISetting>(
  {
    key: { type: String, required: true, trim: true, maxlength: 60 },
    value: { type: Schema.Types.Mixed, required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  baseSchemaOptions<ISetting>(),
);

settingSchema.index({ key: 1 }, { unique: true });

export type SettingDocument = HydratedDocument<ISetting>;
export const Setting = model<ISetting>('Setting', settingSchema);
