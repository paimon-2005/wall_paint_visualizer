import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import {
  createFeedback,
  listFeedback,
  listMyFeedback,
  updateFeedback,
} from './feedback.controller';
import {
  createFeedbackSchema,
  feedbackIdParamsSchema,
  listFeedbackQuerySchema,
  updateFeedbackSchema,
} from './feedback.schema';

export const feedbackRouter = Router();

feedbackRouter.use(authenticate);

feedbackRouter.post('/', validate({ body: createFeedbackSchema }), createFeedback);
feedbackRouter.get('/me', listMyFeedback);

// Admin inbox.
feedbackRouter.get(
  '/',
  requireRole('admin'),
  validate({ query: listFeedbackQuerySchema }),
  listFeedback,
);
feedbackRouter.patch(
  '/:id',
  requireRole('admin'),
  validate({ params: feedbackIdParamsSchema, body: updateFeedbackSchema }),
  updateFeedback,
);
