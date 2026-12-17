import type { Request, Response } from 'express';
import { AnalyticsEvent } from '../../models/AnalyticsEvent';
import { Color } from '../../models/Color';
import { Feedback } from '../../models/Feedback';
import { Pattern } from '../../models/Pattern';
import { Project } from '../../models/Project';
import { User } from '../../models/User';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { recordEvent } from './analytics.service';
import type { TrackEventInput } from './analytics.schema';

const DAILY_DAYS = 14;

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export const trackEvent = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const { type } = req.body as TrackEventInput;

  const recorded = await recordEvent(req.user.id, type);
  res.status(202).json({ success: true, data: { recorded } });
});

/** Admin dashboard numbers. */
export const getSummary = asyncHandler(async (_req: Request, res: Response) => {
  // Start at UTC midnight so the day buckets line up with the $dateToString grouping below.
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const since = new Date(today);
  since.setUTCDate(since.getUTCDate() - (DAILY_DAYS - 1));

  const [users, projects, colours, patterns, feedbackOpen, events, eventsByType, dailyRows, topRows] =
    await Promise.all([
      User.countDocuments(),
      Project.countDocuments(),
      Color.countDocuments(),
      Pattern.countDocuments(),
      Feedback.countDocuments({ status: 'new' }),
      AnalyticsEvent.countDocuments(),
      AnalyticsEvent.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$type', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      AnalyticsEvent.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: since } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Project.aggregate<{ _id: unknown; count: number; color: { name?: string; hex?: string } | null }>(
        [
          { $match: { colorId: { $ne: null } } },
          { $group: { _id: '$colorId', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 5 },
          {
            $lookup: {
              from: 'colors',
              localField: '_id',
              foreignField: '_id',
              as: 'color',
            },
          },
          { $unwind: { path: '$color', preserveNullAndEmptyArrays: true } },
        ],
      ),
    ]);

  const dayCounts = new Map(dailyRows.map((row) => [row._id, row.count]));
  const daily: { date: string; count: number }[] = [];
  for (let index = 0; index < DAILY_DAYS; index += 1) {
    const day = new Date(since);
    day.setUTCDate(day.getUTCDate() + index);
    const key = isoDay(day);
    daily.push({ date: key, count: dayCounts.get(key) ?? 0 });
  }

  res.status(200).json({
    success: true,
    data: {
      totals: { users, projects, colours, patterns, events, feedbackOpen },
      eventsByType: eventsByType.map((row) => ({ type: row._id, count: row.count })),
      daily,
      topColours: topRows.map((row) => ({
        colorId: String(row._id),
        name: row.color?.name ?? 'Deleted colour',
        hex: row.color?.hex ?? '#9CA3AF',
        count: row.count,
      })),
    },
  });
});
