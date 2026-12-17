import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import multer from 'multer';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { readImageMeta, type ImageMeta } from '../../utils/imageMeta';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'] as const;
const CLOUDINARY_FOLDER = 'smart-wall-paint';

export const uploadRoot = path.resolve(process.cwd(), env.uploadDir);

const hasCloudinaryConfig = Boolean(
  env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret,
);

// Render wipes its disk on every deploy, so production sends photos to Cloudinary.
// Local disk stays in use in development and when the Cloudinary keys are missing.
export const usesCloudinary = env.isProduction && hasCloudinaryConfig;

if (hasCloudinaryConfig) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
    secure: true,
  });
}

/** The browser MIME type is a first filter only; the bytes are checked after parsing. */
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter(_req, file, callback) {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype as (typeof ALLOWED_MIME_TYPES)[number])) {
      return callback(ApiError.badRequest('Only JPG and PNG images are allowed'));
    }
    return callback(null, true);
  },
});

export interface StoredImage extends ImageMeta {
  url: string;
  sizeBytes: number;
}

function cloudinaryPrefix(userId: string): string {
  return `${CLOUDINARY_FOLDER}/${userId}/`;
}

function cloudinaryBaseUrl(): string {
  return `https://res.cloudinary.com/${env.cloudinaryCloudName}/image/upload/`;
}

function isCloudinaryUrl(url: string): boolean {
  return Boolean(env.cloudinaryCloudName) && url.startsWith(cloudinaryBaseUrl());
}

/** Cloudinary public id (folder + name, no extension) from a secure_url. */
function cloudinaryPublicId(url: string): string | undefined {
  if (!isCloudinaryUrl(url)) return undefined;
  const rest = url.slice(cloudinaryBaseUrl().length).replace(/^v\d+\//, '');
  const publicId = rest.replace(/\.[a-z0-9]+$/i, '');
  return publicId.length > 0 ? publicId : undefined;
}

/** True when the URL is an upload that belongs to this user. */
export function isOwnedImageUrl(url: string, userId: string): boolean {
  if (usesCloudinary) {
    const publicId = cloudinaryPublicId(url);
    return publicId !== undefined && publicId.startsWith(cloudinaryPrefix(userId));
  }
  return url.startsWith(`/uploads/${userId}/`);
}

function uploadBufferToCloudinary(userId: string, buffer: Buffer): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${CLOUDINARY_FOLDER}/${userId}`,
        resource_type: 'image',
        public_id: crypto.randomUUID(),
        overwrite: false,
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error('Cloudinary upload failed'));
          return;
        }
        resolve(result);
      },
    );
    stream.end(buffer);
  });
}

/** Stores a checked image (Cloudinary in production, uploads/<userId>/ locally) and returns its URL. */
export async function storeUserImage(
  userId: string,
  buffer: Buffer,
  meta: ImageMeta,
): Promise<StoredImage> {
  if (usesCloudinary) {
    const result = await uploadBufferToCloudinary(userId, buffer);
    return { ...meta, url: result.secure_url, sizeBytes: buffer.length };
  }

  const folder = path.join(uploadRoot, userId);
  await fs.mkdir(folder, { recursive: true });

  const fileName = `${crypto.randomUUID()}.${meta.format === 'png' ? 'png' : 'jpg'}`;
  await fs.writeFile(path.join(folder, fileName), buffer);

  return {
    ...meta,
    url: `/uploads/${userId}/${fileName}`,
    sizeBytes: buffer.length,
  };
}

/** Turns an /uploads URL into an absolute path, and refuses anything outside the folder. */
export function uploadPathFromUrl(url: string): string | undefined {
  const name = url.replace(/^\/uploads\//, '');
  if (!name || name.includes('..')) return undefined;

  const resolved = path.resolve(uploadRoot, name);
  if (!resolved.startsWith(uploadRoot + path.sep)) return undefined;
  return resolved;
}

/** Reads an uploaded file and checks that it is a real JPG or PNG. */
export async function readStoredImage(url: string): Promise<StoredImage | null> {
  if (isCloudinaryUrl(url)) {
    if (!usesCloudinary) return null;
    const publicId = cloudinaryPublicId(url);
    if (!publicId || !publicId.startsWith(`${CLOUDINARY_FOLDER}/`)) return null;

    const response = await fetch(url).catch(() => undefined);
    if (!response || !response.ok) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > MAX_UPLOAD_BYTES) return null;

    const meta = readImageMeta(buffer);
    if (!meta) return null;
    return { ...meta, url, sizeBytes: buffer.length };
  }

  const filePath = uploadPathFromUrl(url);
  if (!filePath) return null;

  const buffer = await fs.readFile(filePath).catch(() => undefined);
  if (!buffer) return null;

  const meta = readImageMeta(buffer);
  if (!meta) return null;

  return { ...meta, url, sizeBytes: buffer.length };
}

/** Removes an uploaded image, locally or on Cloudinary. */
export async function removeStoredImage(url: string): Promise<void> {
  if (isCloudinaryUrl(url)) {
    if (!hasCloudinaryConfig) return;
    const publicId = cloudinaryPublicId(url);
    if (publicId && publicId.startsWith(`${CLOUDINARY_FOLDER}/`)) {
      await cloudinary.uploader.destroy(publicId, { resource_type: 'image' }).catch(() => undefined);
    }
    return;
  }

  const filePath = uploadPathFromUrl(url);
  if (!filePath) return;
  await fs.unlink(filePath).catch(() => undefined);
}
