import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import { getProfile, listUsers, updateProfile } from './users.controller';
import { listUsersQuerySchema, updateProfileSchema } from './users.schema';

export const usersRouter = Router();

usersRouter.use(authenticate);

usersRouter.get('/me', getProfile);
usersRouter.patch('/me', validate({ body: updateProfileSchema }), updateProfile);

// Admin: list all users.
usersRouter.get('/', requireRole('admin'), validate({ query: listUsersQuerySchema }), listUsers);
