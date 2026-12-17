import type { Request, Response } from 'express';
import { Setting } from '../../models/Setting';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { DEFAULT_SETTINGS, SETTING_KEYS, type SettingValues, type UpdateSettingsInput } from './settings.schema';

/** Merges the stored rows over the defaults, so every key is always present. */
export async function readSettings(): Promise<SettingValues> {
  // Read every row, not { key: { $in: ... } }: sanitizeFilter wraps operator objects in $eq.
  const rows = await Setting.find();
  const values: SettingValues = { ...DEFAULT_SETTINGS };

  for (const row of rows) {
    if (!(row.key in values)) continue;
    const key = row.key as keyof SettingValues;
    Object.assign(values, { [key]: row.value as SettingValues[typeof key] });
  }

  return values;
}

export const getSettings = asyncHandler(async (_req: Request, res: Response) => {
  const values = await readSettings();
  const updatedAt = await Setting.findOne().sort({ updatedAt: -1 }).select('updatedAt');

  res.status(200).json({
    success: true,
    data: {
      values,
      updatedAt: updatedAt?.updatedAt ?? null,
    },
  });
});

export const updateSettings = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const input = req.body as UpdateSettingsInput;
  const keys = Object.keys(input) as (keyof SettingValues)[];

  await Promise.all(
    keys.map((key) =>
      Setting.findOneAndUpdate(
        { key },
        { key, value: input[key], updatedBy: req.user?.id },
        { upsert: true, new: true, runValidators: true },
      ),
    ),
  );

  res.status(200).json({ success: true, data: { values: await readSettings() } });
});
