import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const favouriteColorParamsSchema = z.object({ id: objectId });
export const favouritePatternParamsSchema = z.object({ id: objectId });
