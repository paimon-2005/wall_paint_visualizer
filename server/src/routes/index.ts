import { Router } from 'express';
import mongoose from 'mongoose';
import { analyticsRouter } from '../modules/analytics/analytics.routes';
import { authRouter } from '../modules/auth/auth.routes';
import { colorsRouter } from '../modules/colors/colors.routes';
import { favouritesRouter } from '../modules/favourites/favourites.routes';
import { feedbackRouter } from '../modules/feedback/feedback.routes';
import { patternsRouter } from '../modules/patterns/patterns.routes';
import { projectsRouter } from '../modules/projects/projects.routes';
import { settingsRouter } from '../modules/settings/settings.routes';
import { uploadsRouter } from '../modules/uploads/uploads.routes';
import { usersRouter } from '../modules/users/users.routes';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  // 0 disconnected, 1 connected, 2 connecting, 3 disconnecting
  const states: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  res.status(200).json({
    status: 'ok',
    success: true,
    data: {
      status: 'ok',
      database: states[mongoose.connection.readyState] ?? 'unknown',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/colors', colorsRouter);
apiRouter.use('/patterns', patternsRouter);
apiRouter.use('/settings', settingsRouter);
apiRouter.use('/uploads', uploadsRouter);
apiRouter.use('/projects', projectsRouter);
apiRouter.use('/favourites', favouritesRouter);
apiRouter.use('/feedback', feedbackRouter);
apiRouter.use('/analytics', analyticsRouter);
