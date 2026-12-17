import type { PatternCategory } from '../../models/Pattern';

export interface SeedPattern {
  name: string;
  slug: string;
  category: PatternCategory;
  description: string;
  imageUrl: string;
  thumbnailUrl: string;
  sortOrder: number;
}

/** 12 seamless tiles served from server/public/patterns. */
export const seedPatterns: SeedPattern[] = [
  { name: 'Linen Weave', slug: 'linen-weave', category: 'textile', description: 'Fine crossed threads that read as painted fabric.', imageUrl: '/static/patterns/linen-weave.svg', thumbnailUrl: '/static/patterns/linen-weave.svg', sortOrder: 10 },
  { name: 'Herringbone', slug: 'herringbone', category: 'geometric', description: 'Classic V shaped tile layout.', imageUrl: '/static/patterns/herringbone.svg', thumbnailUrl: '/static/patterns/herringbone.svg', sortOrder: 20 },
  { name: 'Chevron', slug: 'chevron', category: 'geometric', description: 'Sharp zigzag bands with a modern look.', imageUrl: '/static/patterns/chevron.svg', thumbnailUrl: '/static/patterns/chevron.svg', sortOrder: 30 },
  { name: 'Polka Dot', slug: 'polka-dot', category: 'geometric', description: 'Evenly spaced dots for playrooms and studies.', imageUrl: '/static/patterns/polka-dot.svg', thumbnailUrl: '/static/patterns/polka-dot.svg', sortOrder: 40 },
  { name: 'Diagonal Stripe', slug: 'diagonal-stripe', category: 'geometric', description: 'Thin diagonal lines that add height.', imageUrl: '/static/patterns/diagonal-stripe.svg', thumbnailUrl: '/static/patterns/diagonal-stripe.svg', sortOrder: 50 },
  { name: 'Faux Brick', slug: 'faux-brick', category: 'brick', description: 'Brick courses like an exposed loft wall.', imageUrl: '/static/patterns/faux-brick.svg', thumbnailUrl: '/static/patterns/faux-brick.svg', sortOrder: 60 },
  { name: 'Triangle Mosaic', slug: 'triangle-mosaic', category: 'geometric', description: 'Repeating triangles for a bold accent.', imageUrl: '/static/patterns/triangle-mosaic.svg', thumbnailUrl: '/static/patterns/triangle-mosaic.svg', sortOrder: 70 },
  { name: 'Damask Floral', slug: 'damask-floral', category: 'floral', description: 'Symmetrical floral medallions.', imageUrl: '/static/patterns/damask-floral.svg', thumbnailUrl: '/static/patterns/damask-floral.svg', sortOrder: 80 },
  { name: 'Marble Vein', slug: 'marble-vein', category: 'stone', description: 'Soft grey veins of polished marble.', imageUrl: '/static/patterns/marble-vein.svg', thumbnailUrl: '/static/patterns/marble-vein.svg', sortOrder: 90 },
  { name: 'Concrete Texture', slug: 'concrete-texture', category: 'stone', description: 'Matte cement grain with light speckle.', imageUrl: '/static/patterns/concrete-texture.svg', thumbnailUrl: '/static/patterns/concrete-texture.svg', sortOrder: 100 },
  { name: 'Terrazzo', slug: 'terrazzo', category: 'stone', description: 'Scattered chips in warm and cool tones.', imageUrl: '/static/patterns/terrazzo.svg', thumbnailUrl: '/static/patterns/terrazzo.svg', sortOrder: 110 },
  { name: 'Bamboo Slat', slug: 'bamboo-slat', category: 'wood', description: 'Vertical slats of a bamboo screen.', imageUrl: '/static/patterns/bamboo-slat.svg', thumbnailUrl: '/static/patterns/bamboo-slat.svg', sortOrder: 120 },
];
