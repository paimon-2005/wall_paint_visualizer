import { ApiError } from './ApiError';

/** Lowercase, hyphen separated slug. Throws when the text has no letters or digits. */
export function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  if (!slug) throw ApiError.badRequest('A slug cannot be made from this name, add letters or digits');
  return slug;
}

/** Escapes user input so it cannot change the meaning of a RegExp. */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
