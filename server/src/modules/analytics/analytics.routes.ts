import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import { getSummary, trackEvent } from './analytics.controller';
import { trackEventSchema } from './analytics.schema';

export const analyticsRouter = Router();

analyticsRouter.use(authenticate);

analyticsRouter.post('/events', validate({ body: trackEventSchema }), trackEvent);
analyticsRouter.get('/summary', requireRole('admin'), getSummary);
