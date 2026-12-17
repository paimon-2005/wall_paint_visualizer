import { z } from 'zod';
import { BLEND_MODES, WALL_TOOLS } from '../../models/Project';
import { COLOR_FINISHES } from '../../models/Color';

export const PROJECT_WALL_LIMIT = 300;
/** Keeps one project document well under the 16 MB MongoDB limit. */
export const PROJECT_POINT_LIMIT = 20_000;

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

const pointSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});

const wallSchema = z
  .object({
    tool: z.enum(WALL_TOOLS),
    points: z.array(pointSchema).min(2).max(4000),
    brushSize: z.number().min(0.002).max(0.4).optional(),
    colorId: objectId.nullable().optional(),
    patternId: objectId.nullable().optional(),
    blendMode: z.enum(BLEND_MODES).optional(),
    opacity: z.number().min(0).max(1).optional(),
    patternOpacity: z.number().min(0).max(1).optional(),
    finish: z.enum(COLOR_FINISHES).optional(),
  })
  .refine((wall) => wall.tool !== 'polygon' || wall.points.length >= 3, {
    message: 'A polygon needs at least 3 points',
    path: ['points'],
  });

const wallsSchema = z
  .array(wallSchema)
  .max(PROJECT_WALL_LIMIT, `A project can hold at most ${PROJECT_WALL_LIMIT} walls`)
  .refine((walls) => walls.reduce((sum, wall) => sum + wall.points.length, 0) <= PROJECT_POINT_LIMIT, {
    message: 'The selection holds too many points',
  });

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (value) =>
        /^\/uploads\/[a-f0-9]{24}\/[a-z0-9-]+\.(png|jpg)$/.test(value) ||
        /^https:\/\/res\.cloudinary\.com\/[a-z0-9_-]+\/image\/upload\/[A-Za-z0-9_./-]+$/.test(value),
      'imageUrl must be an uploaded image',
    ),
});

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
    walls: wallsSchema,
    colorId: objectId.nullable(),
    patternId: objectId.nullable(),
    finish: z.enum(COLOR_FINISHES),
    opacity: z.number().min(0).max(1),
    patternOpacity: z.number().min(0).max(1),
    blendMode: z.enum(BLEND_MODES),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: 'No changes given' });

export const listProjectsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(80).optional(),
  sort: z.enum(['newest', 'oldest', 'name']).default('newest'),
});

export const projectIdParamsSchema = z.object({ id: objectId });

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;
