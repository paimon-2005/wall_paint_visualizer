import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from './projects.controller';
import {
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdParamsSchema,
  updateProjectSchema,
} from './projects.schema';

export const projectsRouter = Router();

projectsRouter.use(authenticate);

projectsRouter.get('/', validate({ query: listProjectsQuerySchema }), listProjects);
projectsRouter.post('/', validate({ body: createProjectSchema }), createProject);
projectsRouter.get('/:id', validate({ params: projectIdParamsSchema }), getProject);
projectsRouter.patch(
  '/:id',
  validate({ params: projectIdParamsSchema, body: updateProjectSchema }),
  updateProject,
);
projectsRouter.delete('/:id', validate({ params: projectIdParamsSchema }), deleteProject);
