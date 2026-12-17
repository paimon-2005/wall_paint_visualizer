import type { RequestHandler } from 'express';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { verifyAccessToken } from '../utils/tokens';

/**
 * Like `authenticate`, but a missing token is allowed and the request stays public.
 * A token that is present must still be valid, so an admin can see inactive rows
 * on the same public list endpoint.
 */
export const optionalAuthenticate: RequestHandler = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header) return next();
  if (!header.startsWith('Bearer ')) throw ApiError.unauthorized('Missing bearer token');

  const token = header.slice('Bearer '.length).trim();
  if (!token) throw ApiError.unauthorized('Missing bearer token');

  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('Account no longer exists');

  req.user = { id: user.id, email: user.email, role: user.role, name: user.name };
  return next();
});
