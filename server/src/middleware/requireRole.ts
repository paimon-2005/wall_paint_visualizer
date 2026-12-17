import type { RequestHandler } from 'express';
import type { Role } from '../models/User';
import { ApiError } from '../utils/ApiError';

/** Role gate. Always mount after `authenticate`. */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden('Admin access required'));
    return next();
  };
}
