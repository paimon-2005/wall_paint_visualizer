import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { uploadImage } from './upload.storage';
import { uploadImageHandler } from './uploads.controller';

export const uploadsRouter = Router();

// One image per request, field name "image". Limits and type checks live in upload.storage.
uploadsRouter.post('/', authenticate, uploadImage.single('image'), uploadImageHandler);
