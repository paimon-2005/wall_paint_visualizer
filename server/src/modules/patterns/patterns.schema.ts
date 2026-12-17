import { z } from 'zod';
import { PATTERN_CATEGORIES } from '../../models/Pattern';

const imagePath = z
  .string()
  .trim()
  .max(500, 'URL is too long')
  .regex(/^(https?:\/\/|\/)/, 'URL must start with http://, https:// or /');

const basePattern = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60, 'Name is too long'),
  // Omitted on create: the slug is made from the name.
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug may only hold lowercase letters, digits and hyphens')
    .max(60)
    .optional(),
  category: z.enum(PATTERN_CATEGORIES).default('textile'),
  description: z.string().trim().max(280).optional(),
  imageUrl: imagePath,
  thumbnailUrl: imagePath.optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const createPatternSchema = basePattern;

export const updatePatternSchema = basePattern
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: 'No changes given' });

const booleanQuery = z
  .enum(['true', 'false'])
  .optional()
  .transform((value) => value === 'true');

export const listPatternsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  category: z.enum(PATTERN_CATEGORIES).optional(),
  search: z.string().trim().max(60).optional(),
  includeInactive: booleanQuery,
  sort: z.enum(['name', 'newest', 'sortOrder']).default('sortOrder'),
});

export const patternIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid pattern id'),
});

export type CreatePatternInput = z.infer<typeof createPatternSchema>;
export type UpdatePatternInput = z.infer<typeof updatePatternSchema>;
export type ListPatternsQuery = z.infer<typeof listPatternsQuerySchema>;
