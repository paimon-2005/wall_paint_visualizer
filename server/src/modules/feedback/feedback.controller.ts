import type { Request, Response } from 'express';
import type { FilterQuery } from 'mongoose';
import { Feedback, type IFeedback } from '../../models/Feedback';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { paginationMeta } from '../../utils/pagination';
import { assertPaginationInput, buildPagination } from '../../middleware/validate';
import type { CreateFeedbackInput, ListFeedbackQuery, UpdateFeedbackInput } from './feedback.schema';

function requireUser(req: Request): string {
  if (!req.user) throw ApiError.unauthorized();
  return req.user.id;
}

export const createFeedback = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const input = req.body as CreateFeedbackInput;

  const feedback = await Feedback.create({ user: userId, ...input });
  res.status(201).json({ success: true, data: { feedback: feedback.toJSON() } });
});

export const listMyFeedback = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const items = await Feedback.find({ user: userId }).sort({ createdAt: -1 }).limit(50);

  res.status(200).json({ success: true, data: { items: items.map((item) => item.toJSON()) } });
});

/** Admin inbox with the author's name and email attached. */
export const listFeedback = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, status } = req.query as unknown as ListFeedbackQuery;
  assertPaginationInput(page, limit);

  const filter: FilterQuery<IFeedback> = {};
  if (status) filter.status = status;

  const { skip } = buildPagination(page, limit);
  const [rows, total] = await Promise.all([
    Feedback.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate<{ user: { name: string; email: string } | null }>('user', 'name email'),
    Feedback.countDocuments(filter),
  ]);

  const items = rows.map((row) => {
    const json = row.toJSON() as Record<string, unknown>;
    const author = row.user as unknown as { id?: string; name?: string; email?: string } | null;
    return {
      ...json,
      user: author ? { id: author.id, name: author.name, email: author.email } : null,
    };
  });

  res.status(200).json({
    success: true,
    data: { items, pagination: paginationMeta(total, page, limit) },
  });
});

export const updateFeedback = asyncHandler(async (req: Request, res: Response) => {
  const { status } = req.body as UpdateFeedbackInput;
  const feedback = await Feedback.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true },
  );
  if (!feedback) throw ApiError.notFound('Feedback not found');

  res.status(200).json({ success: true, data: { feedback: feedback.toJSON() } });
});
