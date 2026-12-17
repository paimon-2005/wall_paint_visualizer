import type { CookieOptions, Response } from 'express';
import { env } from '../config/env';

export const REFRESH_COOKIE = 'swp_refresh';
// The client and the API share one origin in production, so the cookie can stay on the root path.
const REFRESH_COOKIE_PATH = '/';

function baseOptions(): CookieOptions {
  const options: CookieOptions = {
    httpOnly: true,
    secure: env.isProduction,
    // Lax works because the web app and the API are on the same site.
    sameSite: 'lax',
    path: REFRESH_COOKIE_PATH,
  };
  if (env.cookieDomain) options.domain = env.cookieDomain;
  return options;
}

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE, token, {
    ...baseOptions(),
    maxAge: env.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
  });
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, baseOptions());
}
