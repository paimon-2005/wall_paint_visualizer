import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import { getSettings, updateSettings } from './settings.controller';
import { updateSettingsSchema } from './settings.schema';

export const settingsRouter = Router();

// The storefront needs the public values (site name, upload limit, defaults).
settingsRouter.get('/', getSettings);

settingsRouter.patch(
  '/',
  authenticate,
  requireRole('admin'),
  validate({ body: updateSettingsSchema }),
  updateSettings,
);
