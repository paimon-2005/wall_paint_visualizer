import bcrypt from 'bcryptjs';
import { env } from '../../config/env';
import { RefreshToken } from '../../models/RefreshToken';
import { User, type Role, type UserDocument } from '../../models/User';
import { ApiError } from '../../utils/ApiError';
import {
  hashToken,
  newTokenId,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/tokens';
import type { LoginInput, RegisterInput } from './auth.schema';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

export interface AuthResult {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
}

export function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

async function issueSession(user: UserDocument): Promise<AuthResult> {
  const jti = newTokenId();
  const refreshToken = signRefreshToken({ sub: user.id, jti });
  const expiresAt = new Date(Date.now() + env.refreshTokenTtlDays * 24 * 60 * 60 * 1000);

  await RefreshToken.create({ userId: user._id, tokenHash: hashToken(refreshToken), expiresAt });

  return {
    user: toPublicUser(user),
    accessToken: signAccessToken({ sub: user.id, role: user.role }),
    refreshToken,
  };
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const existing = await User.exists({ email: input.email });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const passwordHash = await bcrypt.hash(input.password, env.bcryptRounds);
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    role: 'user',
  });

  return issueSession(user);
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  const invalid = ApiError.unauthorized('Email or password is incorrect');

  if (!user) {
    // Compare against a dummy hash so the response time does not reveal missing accounts.
    await bcrypt.compare(input.password, '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv');
    throw invalid;
  }

  const matches = await bcrypt.compare(input.password, user.passwordHash);
  if (!matches) throw invalid;

  user.lastLoginAt = new Date();
  await user.save();

  return issueSession(user);
}

/** Rotates a refresh token: the presented token is deleted and a new pair is issued. */
export async function refreshSession(rawToken: string): Promise<AuthResult> {
  const payload = verifyRefreshToken(rawToken);
  const tokenHash = hashToken(rawToken);

  const stored = await RefreshToken.findOneAndDelete({ tokenHash, userId: payload.sub });
  if (!stored) {
    // A valid signature with no stored row means the token was already used or revoked.
    throw ApiError.unauthorized('Session expired, please log in again');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('Account no longer exists');

  return issueSession(user);
}

export async function revokeSession(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  await RefreshToken.deleteOne({ tokenHash: hashToken(rawToken) });
}

export async function revokeAllSessions(userId: string): Promise<void> {
  await RefreshToken.deleteMany({ userId });
}
