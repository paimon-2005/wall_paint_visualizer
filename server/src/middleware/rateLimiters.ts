import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

const jsonLimitHandler = (message: string) => ({
  success: false,
  error: { code: 'TOO_MANY_REQUESTS', message },
});

/** Broad protection for the whole API surface. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isProduction ? 300 : 2000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: jsonLimitHandler('Too many requests, try again later'),
});

/** Tight limit on login/register to slow down credential stuffing and spam signups. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isProduction ? 20 : 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: jsonLimitHandler('Too many authentication attempts, try again in 15 minutes'),
});
