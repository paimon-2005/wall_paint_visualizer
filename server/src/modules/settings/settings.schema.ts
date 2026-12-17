import { z } from 'zod';
import { COLOR_FINISHES } from '../../models/Color';

/**
 * Every editable application setting, with its type and default.
 * A key that is absent from the database falls back to the default here.
 */
const settingsObject = z.object({
  siteName: z.string().trim().min(2).max(80),
  maxUploadSizeMb: z.number().int().min(1).max(5),
  defaultFinish: z.enum(COLOR_FINISHES),
  defaultPatternOpacity: z.number().min(0).max(1),
  allowRegistration: z.boolean(),
  enableAnalytics: z.boolean(),
});

export type SettingValues = z.infer<typeof settingsObject>;
export type SettingKey = keyof SettingValues;

export const DEFAULT_SETTINGS: SettingValues = {
  siteName: 'Smart Wall Paint',
  maxUploadSizeMb: 5,
  defaultFinish: 'matte',
  defaultPatternOpacity: 0.85,
  allowRegistration: true,
  enableAnalytics: true,
};

export const SETTING_KEYS = Object.keys(settingsObject.shape) as SettingKey[];

export const updateSettingsSchema = settingsObject
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'No settings given' });

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
