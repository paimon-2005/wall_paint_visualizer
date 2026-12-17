import { z } from 'zod';
import { COLOR_CATEGORIES, COLOR_FINISHES } from '../../models/Color';

const hexColor = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Hex colour must look like #A1B2C3')
  .transform((value) => value.toUpperCase());

export const createColorSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60, 'Name is too long'),
  hex: hexColor,
  category: z.enum(COLOR_CATEGORIES).default('neutral'),
  finish: z.enum(COLOR_FINISHES).default('matte'),
  code: z.string().trim().min(1).max(20).optional(),
  description: z.string().trim().max(280).optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const updateColorSchema = createColorSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: 'No changes given' });

// z.coerce.boolean() would turn the string "false" into true, so parse the two strings instead.
const booleanQuery = z
  .enum(['true', 'false'])
  .optional()
  .transform((value) => value === 'true');

export const listColorsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  category: z.enum(COLOR_CATEGORIES).optional(),
  finish: z.enum(COLOR_FINISHES).optional(),
  search: z.string().trim().max(60).optional(),
  includeInactive: booleanQuery,
  sort: z.enum(['name', 'newest', 'sortOrder']).default('sortOrder'),
});

export const colorIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid colour id'),
});

export type CreateColorInput = z.infer<typeof createColorSchema>;
export type UpdateColorInput = z.infer<typeof updateColorSchema>;
export type ListColorsQuery = z.infer<typeof listColorsQuerySchema>;
