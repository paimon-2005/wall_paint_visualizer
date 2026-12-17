import type { Request, Response } from 'express';
import { Color } from '../../models/Color';
import { Pattern } from '../../models/Pattern';
import { User } from '../../models/User';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

function requireUser(req: Request): string {
  if (!req.user) throw ApiError.unauthorized();
  return req.user.id;
}

/**
 * Reads the user's favourites and keeps their order (newest first).
 * Both catalogues are read whole: they are small, and filter sanitising breaks $in.
 */
async function readFavourites(userId: string) {
  const user = await User.findById(userId).select('favouriteColors favouritePatterns');
  if (!user) throw ApiError.notFound('User not found');

  const [colors, patterns] = await Promise.all([
    Color.find({ isActive: true }),
    Pattern.find({ isActive: true }),
  ]);

  const colorMap = new Map(colors.map((item) => [item.id, item]));
  const patternMap = new Map(patterns.map((item) => [item.id, item]));

  return {
    colors: user.favouriteColors
      .map((id) => colorMap.get(String(id)))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .map((item) => item.toJSON()),
    patterns: user.favouritePatterns
      .map((id) => patternMap.get(String(id)))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .map((item) => item.toJSON()),
  };
}

export const getFavourites = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  res.status(200).json({ success: true, data: await readFavourites(userId) });
});

export const addFavouriteColor = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const exists = await Color.exists({ _id: req.params.id, isActive: true });
  if (!exists) throw ApiError.notFound('Colour not found');

  await User.updateOne({ _id: userId }, { $addToSet: { favouriteColors: req.params.id } });
  res.status(200).json({ success: true, data: await readFavourites(userId) });
});

export const removeFavouriteColor = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  await User.updateOne({ _id: userId }, { $pull: { favouriteColors: req.params.id } });
  res.status(200).json({ success: true, data: await readFavourites(userId) });
});

export const addFavouritePattern = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const exists = await Pattern.exists({ _id: req.params.id, isActive: true });
  if (!exists) throw ApiError.notFound('Pattern not found');

  await User.updateOne({ _id: userId }, { $addToSet: { favouritePatterns: req.params.id } });
  res.status(200).json({ success: true, data: await readFavourites(userId) });
});

export const removeFavouritePattern = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  await User.updateOne({ _id: userId }, { $pull: { favouritePatterns: req.params.id } });
  res.status(200).json({ success: true, data: await readFavourites(userId) });
});
