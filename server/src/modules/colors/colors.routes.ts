import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { optionalAuthenticate } from '../../middleware/optionalAuthenticate';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import { createColor, deleteColor, getColor, listColors, updateColor } from './colors.controller';
import {
  colorIdParamsSchema,
  createColorSchema,
  listColorsQuerySchema,
  updateColorSchema,
} from './colors.schema';

export const colorsRouter = Router();

// Public reads. A valid admin token unlocks inactive rows through `includeInactive`.
colorsRouter.get('/', optionalAuthenticate, validate({ query: listColorsQuerySchema }), listColors);
colorsRouter.get('/:id', optionalAuthenticate, validate({ params: colorIdParamsSchema }), getColor);

// Admin writes.
colorsRouter.post(
  '/',
  authenticate,
  requireRole('admin'),
  validate({ body: createColorSchema }),
  createColor,
);
colorsRouter.patch(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: colorIdParamsSchema, body: updateColorSchema }),
  updateColor,
);
colorsRouter.delete(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: colorIdParamsSchema }),
  deleteColor,
);
