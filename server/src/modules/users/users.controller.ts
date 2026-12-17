import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { env } from '../../config/env';
import { RefreshToken } from '../../models/RefreshToken';
import { User } from '../../models/User';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { escapeRegex } from '../../utils/strings';
import { toPublicUser } from '../auth/auth.service';
import type { ListUsersQuery, UpdateProfileInput } from './users.schema';

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.notFound('User not found');

  res.status(200).json({
    success: true,
    data: { user: toPublicUser(user) },
  });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const input = req.body as UpdateProfileInput;

  const user = await User.findById(req.user.id).select('+passwordHash');
  if (!user) throw ApiError.notFound('User not found');

  if (input.name !== undefined) user.name = input.name;

  if (input.newPassword) {
    const matches = await bcrypt.compare(input.currentPassword ?? '', user.passwordHash);
    if (!matches) throw ApiError.badRequest('Current password is incorrect');
    user.passwordHash = await bcrypt.hash(input.newPassword, env.bcryptRounds);
    // A password change ends every other session.
    await RefreshToken.deleteMany({ userId: user._id });
  }

  await user.save();

  res.status(200).json({
    success: true,
    data: {
      user: toPublicUser(user),
      passwordChanged: Boolean(input.newPassword),
    },
  });
});

/** Admin only: paginated user list. */
export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, role, search } = req.query as unknown as ListUsersQuery;

  const filter: Record<string, unknown> = {};
  if (role) filter.role = role;
  if (search) {
    // A RegExp value, not { $regex }, because sanitizeFilter wraps operator objects in $eq.
    const term = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: term }, { email: term }];
  }

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items: items.map(toPublicUser),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});
