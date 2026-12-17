import crypto from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { ApiError } from './ApiError';
import type { Role } from '../models/User';

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

export interface RefreshTokenPayload {
  sub: string;
  /** Token id, used to rotate and revoke single refresh tokens. */
  jti: string;
}

function signOptions(expiresIn: string): SignOptions {
  return {
    expiresIn: expiresIn as SignOptions['expiresIn'],
    algorithm: 'HS256',
  };
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.accessTokenSecret, signOptions(env.accessTokenTtl));
}

export function signRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, env.refreshTokenSecret, signOptions(`${env.refreshTokenTtlDays}d`));
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.accessTokenSecret, { algorithms: ['HS256'] });
    if (typeof decoded === 'string' || typeof decoded.sub !== 'string') {
      throw ApiError.unauthorized('Invalid access token');
    }
    const role: Role = decoded.role === 'admin' ? 'admin' : 'user';
    return { sub: decoded.sub, role };
  } catch {
    throw ApiError.unauthorized('Access token is invalid or expired');
  }
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  try {
    const decoded = jwt.verify(token, env.refreshTokenSecret, { algorithms: ['HS256'] });
    if (
      typeof decoded === 'string' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.jti !== 'string'
    ) {
      throw ApiError.unauthorized('Invalid refresh token');
    }
    return { sub: decoded.sub, jti: decoded.jti };
  } catch {
    throw ApiError.unauthorized('Session expired, please log in again');
  }
}

/** Refresh tokens are stored only as a hash, so a database leak cannot replay them. */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function newTokenId(): string {
  return crypto.randomUUID();
}
