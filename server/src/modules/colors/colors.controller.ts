import type { Request, Response } from 'express';
import type { FilterQuery } from 'mongoose';
import { Color, type IColor } from '../../models/Color';
import { User } from '../../models/User';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { paginationMeta } from '../../utils/pagination';
import { escapeRegex } from '../../utils/strings';
import { assertPaginationInput, buildPagination } from '../../middleware/validate';
import type { CreateColorInput, ListColorsQuery, UpdateColorInput } from './colors.schema';

const sortMap: Record<ListColorsQuery['sort'], Record<string, 1 | -1>> = {
  name: { name: 1 },
  newest: { createdAt: -1 },
  sortOrder: { sortOrder: 1, name: 1 },
};

function isAdmin(req: Request): boolean {
  return req.user?.role === 'admin';
}

export const listColors = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, category, finish, search, includeInactive, sort } =
    req.query as unknown as ListColorsQuery;

  assertPaginationInput(page, limit);
  if (includeInactive && !isAdmin(req)) {
    throw ApiError.forbidden('Admin access required to list inactive colours');
  }

  const filter: FilterQuery<IColor> = {};
  if (!includeInactive) filter.isActive = true;
  if (category) filter.category = category;
  if (finish) filter.finish = finish;
  if (search) filter.name = new RegExp(escapeRegex(search), 'i');

  const { skip } = buildPagination(page, limit);
  const [items, total] = await Promise.all([
    Color.find(filter).sort(sortMap[sort]).skip(skip).limit(limit),
    Color.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items: items.map((item) => item.toJSON()),
      pagination: paginationMeta(total, page, limit),
    },
  });
});

export const getColor = asyncHandler(async (req: Request, res: Response) => {
  const color = await Color.findById(req.params.id);
  // Inactive colours are treated as missing for everyone who is not an admin.
  if (!color || (!color.isActive && !isAdmin(req))) throw ApiError.notFound('Colour not found');

  res.status(200).json({ success: true, data: { color: color.toJSON() } });
});

export const createColor = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const input = req.body as CreateColorInput;

  const color = await Color.create({ ...input, createdBy: req.user.id });

  res.status(201).json({ success: true, data: { color: color.toJSON() } });
});

export const updateColor = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as UpdateColorInput;

  const color = await Color.findById(req.params.id);
  if (!color) throw ApiError.notFound('Colour not found');

  Object.assign(color, input);
  await color.save();

  res.status(200).json({ success: true, data: { color: color.toJSON() } });
});

export const deleteColor = asyncHandler(async (req: Request, res: Response) => {
  const color = await Color.findByIdAndDelete(req.params.id);
  if (!color) throw ApiError.notFound('Colour not found');

  // Users keep favourites, so remove the dangling id with the colour itself.
  await User.updateMany({ favouriteColors: color._id }, { $pull: { favouriteColors: color._id } });

  res.status(200).json({ success: true, data: { id: color.id, deleted: true } });
});
