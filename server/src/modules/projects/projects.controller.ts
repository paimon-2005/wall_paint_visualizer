import type { Request, Response } from 'express';
import type { FilterQuery } from 'mongoose';
import { Color } from '../../models/Color';
import { Pattern } from '../../models/Pattern';
import { Project, type IProject } from '../../models/Project';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { isSensibleSize } from '../../utils/imageMeta';
import { paginationMeta } from '../../utils/pagination';
import { escapeRegex } from '../../utils/strings';
import { assertPaginationInput, buildPagination } from '../../middleware/validate';
import { isOwnedImageUrl, readStoredImage, removeStoredImage } from '../uploads/upload.storage';
import { readSettings } from '../settings/settings.controller';
import { recordEvent } from '../analytics/analytics.service';
import type { CreateProjectInput, ListProjectsQuery, UpdateProjectInput } from './projects.schema';

const sortMap: Record<ListProjectsQuery['sort'], Record<string, 1 | -1>> = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name: { name: 1 },
};

function requireUser(req: Request): string {
  if (!req.user) throw ApiError.unauthorized();
  return req.user.id;
}

async function checkReferences(
  colorIds: (string | null | undefined)[],
  patternIds: (string | null | undefined)[],
): Promise<void> {
  const uniqueColors = [...new Set(colorIds.filter((id): id is string => typeof id === 'string'))];
  const uniquePatterns = [...new Set(patternIds.filter((id): id is string => typeof id === 'string'))];
  const [foundColors, foundPatterns] = await Promise.all([
    Promise.all(uniqueColors.map((colorId) => Color.exists({ _id: colorId }))),
    Promise.all(uniquePatterns.map((patternId) => Pattern.exists({ _id: patternId }))),
  ]);
  if (foundColors.some((found) => !found)) throw ApiError.badRequest('Colour not found');
  if (foundPatterns.some((found) => !found)) throw ApiError.badRequest('Pattern not found');
}

export const createProject = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const { name, imageUrl } = req.body as CreateProjectInput;

  // The image metadata is read from the file itself, never from the request body.
  if (!isOwnedImageUrl(imageUrl, userId)) {
    throw ApiError.badRequest('imageUrl must point to your own upload');
  }

  const stored = await readStoredImage(imageUrl);
  if (!stored) throw ApiError.badRequest('The uploaded image could not be read as JPG or PNG');
  if (!isSensibleSize(stored)) throw ApiError.badRequest('The image is too large in pixels');

  // New rooms start with the admin chosen finish and pattern strength defaults.
  const settings = await readSettings();
  const project = await Project.create({
    user: userId,
    name,
    image: {
      url: stored.url,
      width: stored.width,
      height: stored.height,
      mimeType: stored.mimeType,
      sizeBytes: stored.sizeBytes,
      format: stored.format,
    },
    walls: [],
    finish: settings.defaultFinish,
    patternOpacity: settings.defaultPatternOpacity,
  });

  await recordEvent(userId, 'project_created');
  res.status(201).json({ success: true, data: { project: project.toJSON() } });
});

export const listProjects = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const { page, limit, search, sort } = req.query as unknown as ListProjectsQuery;
  assertPaginationInput(page, limit);

  const filter: FilterQuery<IProject> = { user: userId };
  if (search) filter.name = new RegExp(escapeRegex(search), 'i');

  const { skip } = buildPagination(page, limit);
  const [items, total] = await Promise.all([
    Project.find(filter).sort(sortMap[sort]).skip(skip).limit(limit),
    Project.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items: items.map((item) => item.toJSON()),
      pagination: paginationMeta(total, page, limit),
    },
  });
});

export const getProject = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const project = await Project.findOne({ _id: req.params.id, user: userId });
  if (!project) throw ApiError.notFound('Project not found');

  res.status(200).json({ success: true, data: { project: project.toJSON() } });
});

export const updateProject = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const input = req.body as UpdateProjectInput;

  const project = await Project.findOne({ _id: req.params.id, user: userId });
  if (!project) throw ApiError.notFound('Project not found');

  const walls = input.walls ?? [];
  await checkReferences(
    [input.colorId, ...walls.map((wall) => wall.colorId)],
    [input.patternId, ...walls.map((wall) => wall.patternId)],
  );
  Object.assign(project, input);
  await project.save();

  await recordEvent(userId, 'project_saved');
  res.status(200).json({ success: true, data: { project: project.toJSON() } });
});

export const deleteProject = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const project = await Project.findOneAndDelete({ _id: req.params.id, user: userId });
  if (!project) throw ApiError.notFound('Project not found');

  // The photo belongs to this project, so remove it when no other project still uses it.
  const stillUsed = await Project.exists({ 'image.url': project.image.url });
  if (!stillUsed) await removeStoredImage(project.image.url);

  await recordEvent(userId, 'project_deleted');
  res.status(200).json({ success: true, data: { id: project.id, deleted: true } });
});
