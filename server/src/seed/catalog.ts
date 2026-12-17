import { Color } from '../models/Color';
import { Pattern } from '../models/Pattern';
import { slugify } from '../utils/strings';
import { seedColors } from './data/colors';
import { seedPatterns } from './data/patterns';

export interface CatalogResult {
  colors: number;
  patterns: number;
}

/**
 * Upserts the starter catalogue. Colours are matched by name, patterns by slug,
 * so running it again updates the seed rows instead of duplicating them.
 * The caller must have an open database connection.
 */
export async function seedCatalog(): Promise<CatalogResult> {
  for (const color of seedColors) {
    await Color.findOneAndUpdate(
      { name: color.name },
      { ...color, isActive: true },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }

  for (const pattern of seedPatterns) {
    const slug = slugify(pattern.slug);
    await Pattern.findOneAndUpdate(
      { slug },
      { ...pattern, slug, isActive: true },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }

  return { colors: seedColors.length, patterns: seedPatterns.length };
}
