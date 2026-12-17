import type { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { isSensibleSize, readImageMeta } from '../../utils/imageMeta';
import { storeUserImage } from './upload.storage';

export const uploadImageHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  if (!req.file) throw ApiError.badRequest('Send one image in the "image" field');

  // Multer only saw the claimed MIME type; the bytes must match a real JPG or PNG.
  const meta = readImageMeta(req.file.buffer);
  if (!meta) throw ApiError.badRequest('The file is not a valid JPG or PNG image');
  if (!isSensibleSize(meta)) throw ApiError.badRequest('The image is too large in pixels');

  const stored = await storeUserImage(req.user.id, req.file.buffer, meta);

  res.status(201).json({
    success: true,
    data: {
      upload: {
        url: stored.url,
        width: stored.width,
        height: stored.height,
        mimeType: stored.mimeType,
        sizeBytes: stored.sizeBytes,
      },
    },
  });
});
