import type { Request, Response } from 'express';
import type { FilterQuery } from 'mongoose';
import { Pattern, type IPattern } from '../../models/Pattern';
import { User } from '../../models/User';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { paginationMeta } from '../../utils/pagination';
import { escapeRegex, slugify } from '../../utils/strings';
import { assertPaginationInput, buildPagination } from '../../middleware/validate';
import type {
  CreatePatternInput,
  ListPatternsQuery,
  UpdatePatternInput,
} from './patterns.schema';

const sortMap: Record<ListPatternsQuery['sort'], Record<string, 1 | -1>> = {
  name: { name: 1 },
  newest: { createdAt: -1 },
  sortOrder: { sortOrder: 1, name: 1 },
};

function isAdmin(req: Request): boolean {
  return req.user?.role === 'admin';
}

export const listPatterns = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, category, search, includeInactive, sort } =
    req.query as unknown as ListPatternsQuery;

  assertPaginationInput(page, limit);
  if (includeInactive && !isAdmin(req)) {
    throw ApiError.forbidden('Admin access required to list inactive patterns');
  }

  const filter: FilterQuery<IPattern> = {};
  if (!includeInactive) filter.isActive = true;
  if (category) filter.category = category;
  if (search) {
    const term = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: term }, { slug: term }];
  }

  const { skip } = buildPagination(page, limit);
  const [items, total] = await Promise.all([
    Pattern.find(filter).sort(sortMap[sort]).skip(skip).limit(limit),
    Pattern.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items: items.map((item) => item.toJSON()),
      pagination: paginationMeta(total, page, limit),
    },
  });
});

export const getPattern = asyncHandler(async (req: Request, res: Response) => {
  const pattern = await Pattern.findById(req.params.id);
  if (!pattern || (!pattern.isActive && !isAdmin(req))) {
    throw ApiError.notFound('Pattern not found');
  }

  res.status(200).json({ success: true, data: { pattern: pattern.toJSON() } });
});

export const createPattern = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const input = req.body as CreatePatternInput;

  const pattern = await Pattern.create({
    ...input,
    slug: input.slug ?? slugify(input.name),
    createdBy: req.user.id,
  });

  res.status(201).json({ success: true, data: { pattern: pattern.toJSON() } });
});

export const updatePattern = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as UpdatePatternInput;

  const pattern = await Pattern.findById(req.params.id);
  if (!pattern) throw ApiError.notFound('Pattern not found');

  Object.assign(pattern, input);
  // A renamed pattern keeps its old slug unless the admin sends one explicitly.
  if (input.slug) pattern.slug = input.slug;

  await pattern.save();

  res.status(200).json({ success: true, data: { pattern: pattern.toJSON() } });
});

export const deletePattern = asyncHandler(async (req: Request, res: Response) => {
  const pattern = await Pattern.findByIdAndDelete(req.params.id);
  if (!pattern) throw ApiError.notFound('Pattern not found');

  // Users keep favourites, so remove the dangling id with the pattern itself.
  await User.updateMany(
    { favouritePatterns: pattern._id },
    { $pull: { favouritePatterns: pattern._id } },
  );

  res.status(200).json({ success: true, data: { id: pattern.id, deleted: true } });
});
