import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';
import { ApiError } from '../utils/ApiError';

interface Schemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

/** Parses and replaces request parts with the validated result. Unknown keys are stripped. */
export function validate(schemas: Schemas): RequestHandler {
  return (req, _res, next) => {
    try {
      if (schemas.params) req.params = schemas.params.parse(req.params) as typeof req.params;
      if (schemas.query) req.query = schemas.query.parse(req.query) as typeof req.query;
      if (schemas.body) req.body = schemas.body.parse(req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
}

/** Shared pagination contract for list endpoints. */
export const paginationQuery = {
  page: { description: '1-based page number' },
  limit: { description: 'Items per page, max 100' },
} as const;

export function buildPagination(page: number, limit: number): { skip: number; limit: number } {
  return { skip: (page - 1) * limit, limit };
}

export function assertPaginationInput(page: number, limit: number): void {
  if (page < 1) throw ApiError.badRequest('page must be 1 or greater');
  if (limit < 1 || limit > 100) throw ApiError.badRequest('limit must be between 1 and 100');
}
