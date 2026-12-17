import type { Request, Response } from 'express';
import { RefreshToken } from '../../models/RefreshToken';
import { asyncHandler } from '../../utils/asyncHandler';
import { REFRESH_COOKIE, clearRefreshCookie, setRefreshCookie } from '../../utils/cookies';
import { ApiError } from '../../utils/ApiError';
import { readSettings } from '../settings/settings.controller';
import type { AuthResult } from './auth.service';
import { loginUser, refreshSession, registerUser, revokeSession } from './auth.service';

function sendAuth(res: Response, result: AuthResult, statusCode: number): void {
  setRefreshCookie(res, result.refreshToken);
  res.status(statusCode).json({
    success: true,
    data: {
      user: result.user,
      // The refresh token never goes into the JSON body; it lives in an httpOnly cookie.
      accessToken: result.accessToken,
      tokenType: 'Bearer',
    },
  });
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  // The admin can close public sign ups from the settings panel.
  const settings = await readSettings();
  if (!settings.allowRegistration) throw ApiError.forbidden('Registration is currently closed');

  const result = await registerUser(req.body as Parameters<typeof registerUser>[0]);
  sendAuth(res, result, 201);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginUser(req.body as Parameters<typeof loginUser>[0]);
  sendAuth(res, result, 200);
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const rawToken = req.cookies[REFRESH_COOKIE] as string | undefined;
  if (!rawToken) {
    clearRefreshCookie(res);
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'No active session' },
    });
    return;
  }

  try {
    const result = await refreshSession(rawToken);
    sendAuth(res, result, 200);
  } catch (error) {
    clearRefreshCookie(res);
    throw error;
  }
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const rawToken = req.cookies[REFRESH_COOKIE] as string | undefined;
  await revokeSession(rawToken);
  clearRefreshCookie(res);
  res.status(200).json({ success: true, data: { message: 'Logged out' } });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
    return;
  }
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});

/** Admin helper used by the Phase 2 panel; returns the number of live sessions. */
export const countSessions = async (userId: string): Promise<number> =>
  RefreshToken.countDocuments({ userId });
