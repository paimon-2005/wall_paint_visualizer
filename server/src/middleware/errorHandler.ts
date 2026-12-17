import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} does not exist`));
};

function normalize(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return ApiError.payloadTooLarge('Images must be 5 MB or smaller');
    }
    return ApiError.badRequest(`Upload rejected: ${error.message}`, { field: error.field });
  }

  if (error instanceof ZodError) {
    return ApiError.badRequest(
      'Validation failed',
      error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      })),
    );
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return ApiError.badRequest(
      'Validation failed',
      Object.values(error.errors).map((item) => ({ field: item.path, message: item.message })),
    );
  }

  if (error instanceof mongoose.Error.CastError) {
    return ApiError.badRequest(`Invalid value for ${error.path}`);
  }

  if (typeof error === 'object' && error !== null && 'code' in error) {
    const withCode = error as { code?: unknown; keyValue?: Record<string, unknown> };
    if (withCode.code === 11000) {
      const field = withCode.keyValue ? Object.keys(withCode.keyValue).join(', ') : 'field';
      return ApiError.conflict(`A record with this ${field} already exists`);
    }
  }

  if (error instanceof SyntaxError && 'body' in error) {
    return ApiError.badRequest('Request body is not valid JSON');
  }

  const message = error instanceof Error ? error.message : 'Unexpected error';
  return new ApiError(500, 'INTERNAL_ERROR', env.isProduction ? 'Unexpected error' : message);
}

/** Central error handler: one JSON error shape for the whole API. */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const apiError = normalize(error);
  if (apiError.statusCode >= 500) {
    console.error('[error]', error);
  }
  res.status(apiError.statusCode).json({
    success: false,
    error: {
      code: apiError.code,
      message: apiError.message,
      ...(apiError.details !== undefined ? { details: apiError.details } : {}),
    },
  });
};
