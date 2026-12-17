import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { optionalAuthenticate } from '../../middleware/optionalAuthenticate';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import {
  createPattern,
  deletePattern,
  getPattern,
  listPatterns,
  updatePattern,
} from './patterns.controller';
import {
  createPatternSchema,
  listPatternsQuerySchema,
  patternIdParamsSchema,
  updatePatternSchema,
} from './patterns.schema';

export const patternsRouter = Router();

patternsRouter.get(
  '/',
  optionalAuthenticate,
  validate({ query: listPatternsQuerySchema }),
  listPatterns,
);
patternsRouter.get(
  '/:id',
  optionalAuthenticate,
  validate({ params: patternIdParamsSchema }),
  getPattern,
);

patternsRouter.post(
  '/',
  authenticate,
  requireRole('admin'),
  validate({ body: createPatternSchema }),
  createPattern,
);
patternsRouter.patch(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: patternIdParamsSchema, body: updatePatternSchema }),
  updatePattern,
);
patternsRouter.delete(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: patternIdParamsSchema }),
  deletePattern,
);
