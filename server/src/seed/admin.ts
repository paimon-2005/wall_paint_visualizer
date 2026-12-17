import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';

export interface AdminSeedInput {
  name: string;
  email: string;
  password: string;
}

/**
 * Creates or resets the admin account.
 * The caller must have an open database connection, so the CLI wrappers own connect and close.
 */
export async function seedAdmin(input: AdminSeedInput): Promise<'created' | 'updated'> {
  const email = input.email.toLowerCase();
  if (input.password.length < 8) {
    throw ApiError.badRequest('Admin password must be at least 8 characters');
  }

  const passwordHash = await bcrypt.hash(input.password, env.bcryptRounds);
  const existing = await User.findOne({ email });

  if (existing) {
    existing.name = input.name;
    existing.passwordHash = passwordHash;
    existing.role = 'admin';
    await existing.save();
    return 'updated';
  }

  await User.create({ name: input.name, email, passwordHash, role: 'admin' });
  return 'created';
}

/** Reads the admin account from CLI arguments, ADMIN_* variables or the dev defaults. */
export function adminInputFromArgs(argv: string[]): AdminSeedInput {
  const [, , nameArg, emailArg, passwordArg] = argv;
  return {
    name: nameArg ?? process.env.ADMIN_NAME ?? 'Wall Paint Admin',
    email: emailArg ?? process.env.ADMIN_EMAIL ?? 'admin@wallpaint.local',
    password: passwordArg ?? process.env.ADMIN_PASSWORD ?? 'AdminPass123',
  };
}
