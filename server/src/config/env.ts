import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

// Locally the .env file must win over inherited shell variables (some shells export PORT=0).
// In production the platform environment (Render, AWS) must win over any file.
dotenv.config({
  path: path.resolve(process.cwd(), '.env'),
  override: process.env.NODE_ENV !== 'production',
});

const optionalSecret = z.string().min(32, 'Secrets must be at least 32 characters').optional();
const optionalText = z
  .string()
  .optional()
  .transform((value) => (value && value.trim().length > 0 ? value.trim() : undefined));

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(5000),
  MONGODB_URI: z
    .string()
    .min(1, 'MONGODB_URI is required')
    .refine((value) => value.startsWith('mongodb://') || value.startsWith('mongodb+srv://'), {
      message: 'MONGODB_URI must be a mongodb:// or mongodb+srv:// connection string',
    }),
  // One shared secret signs both tokens. The older pair of secrets is still accepted.
  JWT_SECRET: optionalSecret,
  ACCESS_TOKEN_SECRET: optionalSecret,
  REFRESH_TOKEN_SECRET: optionalSecret,
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().max(90).default(7),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  // Public URL of the web app, comma separated if there are more than one.
  CLIENT_URL: optionalText,
  CORS_ORIGINS: optionalText,
  COOKIE_DOMAIN: optionalText,
  // Some routers refuse SRV queries, which mongodb+srv needs. These are used as a fallback.
  DNS_FALLBACK_SERVERS: z.string().default('8.8.8.8,1.1.1.1'),
  // Room photos land here, one folder per user, and are served at /uploads (local mode only).
  UPLOAD_DIR: z.string().min(1).default('uploads'),
  // Optional built client folder. Defaults to ../../client/dist from the compiled server.
  CLIENT_DIST: optionalText,
  CLOUDINARY_CLOUD_NAME: optionalText,
  CLOUDINARY_API_KEY: optionalText,
  CLOUDINARY_API_SECRET: optionalText,
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
    .join('\n');
  // Fail fast: a bad config must never reach the network layer.
  console.error(`Invalid environment configuration:\n${details}`);
  process.exit(1);
}

const raw = parsed.data;
const accessTokenSecret = raw.JWT_SECRET ?? raw.ACCESS_TOKEN_SECRET;
const refreshTokenSecret = raw.JWT_SECRET ?? raw.REFRESH_TOKEN_SECRET;

if (!accessTokenSecret || !refreshTokenSecret) {
  console.error(
    'Invalid environment configuration:\n  - JWT_SECRET: set JWT_SECRET (at least 32 characters), or both ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET',
  );
  process.exit(1);
}

function parseOriginList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);
}

const isProduction = raw.NODE_ENV === 'production';
// Dev servers live on Vite ports. In production the client is served from the same origin.
const devOrigins = isProduction ? [] : ['http://localhost:5173', 'http://127.0.0.1:5173'];
const renderUrl = process.env.RENDER_EXTERNAL_URL?.replace(/\/+$/, '');
const corsOrigins = [
  ...new Set([
    ...parseOriginList(raw.CLIENT_URL),
    ...parseOriginList(raw.CORS_ORIGINS),
    ...(renderUrl ? [renderUrl] : []),
    ...devOrigins,
  ]),
];

export const env = {
  nodeEnv: raw.NODE_ENV,
  isProduction,
  port: raw.PORT,
  mongoUri: raw.MONGODB_URI,
  accessTokenSecret,
  refreshTokenSecret,
  accessTokenTtl: raw.ACCESS_TOKEN_TTL,
  refreshTokenTtlDays: raw.REFRESH_TOKEN_TTL_DAYS,
  bcryptRounds: raw.BCRYPT_ROUNDS,
  corsOrigins,
  cookieDomain: raw.COOKIE_DOMAIN,
  uploadDir: raw.UPLOAD_DIR,
  clientDist: raw.CLIENT_DIST,
  dnsFallbackServers: raw.DNS_FALLBACK_SERVERS.split(',')
    .map((server) => server.trim())
    .filter((server) => server.length > 0),
  cloudinaryCloudName: raw.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: raw.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: raw.CLOUDINARY_API_SECRET,
} as const;

export type Env = typeof env;
