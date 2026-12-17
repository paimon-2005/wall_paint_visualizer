import type { ColorCategory, ColorFinish } from '../../models/Color';

export interface SeedColor {
  name: string;
  hex: string;
  category: ColorCategory;
  finish: ColorFinish;
  code: string;
  description: string;
  sortOrder: number;
}

/** 48 paint colours: neutrals, warms, cools and mixed tones, so every room mood has options. */
export const seedColors: SeedColor[] = [
  { name: 'Ivory White', hex: '#F5F0E6', category: 'neutral', finish: 'matte', code: 'SWP-101', description: 'Soft off white that makes small rooms feel larger.', sortOrder: 10 },
  { name: 'Warm Cotton', hex: '#EFE6D8', category: 'neutral', finish: 'matte', code: 'SWP-102', description: 'Gentle cream with a hint of warmth.', sortOrder: 20 },
  { name: 'Antique Cream', hex: '#E8DCC0', category: 'neutral', finish: 'matte', code: 'SWP-103', description: 'Classic cream for living rooms and halls.', sortOrder: 30 },
  { name: 'Sandstone Beige', hex: '#D9C7B0', category: 'neutral', finish: 'matte', code: 'SWP-104', description: 'Earthy beige with a calm, grounded feel.', sortOrder: 40 },
  { name: 'Soft Concrete', hex: '#B9B6B0', category: 'neutral', finish: 'matte', code: 'SWP-105', description: 'Industrial grey for a modern finish.', sortOrder: 50 },
  { name: 'Charcoal Grey', hex: '#3E3E42', category: 'neutral', finish: 'matte', code: 'SWP-106', description: 'Deep grey for feature walls.', sortOrder: 60 },
  { name: 'Graphite Stone', hex: '#575B5E', category: 'neutral', finish: 'gloss', code: 'SWP-107', description: 'Reflective stone grey with a glossy sheen.', sortOrder: 70 },
  { name: 'Slate Sky', hex: '#6C879B', category: 'neutral', finish: 'satin', code: 'SWP-108', description: 'Muted blue grey that suits bedrooms.', sortOrder: 80 },
  { name: 'Greige Linen', hex: '#CFC7BA', category: 'neutral', finish: 'matte', code: 'SWP-109', description: 'Grey and beige mix for a soft modern wall.', sortOrder: 90 },
  { name: 'Pebble Taupe', hex: '#A89A8C', category: 'neutral', finish: 'matte', code: 'SWP-110', description: 'Stone taupe that pairs well with wood.', sortOrder: 100 },
  { name: 'Mist Grey', hex: '#D7D9D6', category: 'neutral', finish: 'matte', code: 'SWP-111', description: 'Light cool grey for bright rooms.', sortOrder: 105 },
  { name: 'Cocoa Bean', hex: '#6B5446', category: 'neutral', finish: 'satin', code: 'SWP-112', description: 'Warm brown for a rich accent wall.', sortOrder: 108 },
  { name: 'Toasted Almond', hex: '#C9A98C', category: 'warm', finish: 'matte', code: 'SWP-201', description: 'Nutty tan that warms a north facing room.', sortOrder: 110 },
  { name: 'Terracotta Clay', hex: '#C1663F', category: 'warm', finish: 'matte', code: 'SWP-202', description: 'Clay red for a rustic interior.', sortOrder: 120 },
  { name: 'Burnt Sienna', hex: '#8E3B25', category: 'warm', finish: 'matte', code: 'SWP-203', description: 'Rich earth red with depth.', sortOrder: 130 },
  { name: 'Brick Red', hex: '#A03B33', category: 'warm', finish: 'matte', code: 'SWP-204', description: 'Bold red inspired by old brick walls.', sortOrder: 140 },
  { name: 'Rose Blush', hex: '#E7C3C4', category: 'warm', finish: 'matte', code: 'SWP-205', description: 'Soft pink for a playful corner.', sortOrder: 150 },
  { name: 'Marigold Yellow', hex: '#F2B33D', category: 'warm', finish: 'satin', code: 'SWP-206', description: 'Bright festive yellow.', sortOrder: 160 },
  { name: 'Golden Turmeric', hex: '#D79A2B', category: 'warm', finish: 'satin', code: 'SWP-207', description: 'Spice gold with a satin glow.', sortOrder: 170 },
  { name: 'Mustard Ochre', hex: '#B98A2E', category: 'warm', finish: 'satin', code: 'SWP-208', description: 'Deep mustard for a bold accent wall.', sortOrder: 180 },
  { name: 'Plum Velvet', hex: '#6E4A6E', category: 'warm', finish: 'satin', code: 'SWP-209', description: 'Muted purple with a velvet look.', sortOrder: 190 },
  { name: 'Apricot Blush', hex: '#F1C7A3', category: 'warm', finish: 'satin', code: 'SWP-210', description: 'Peach and cream mix for a soft glow.', sortOrder: 191 },
  { name: 'Coral Clay', hex: '#E07A5F', category: 'warm', finish: 'satin', code: 'SWP-211', description: 'Orange and pink mix that brightens a room.', sortOrder: 192 },
  { name: 'Dusty Rose', hex: '#C98A8F', category: 'warm', finish: 'matte', code: 'SWP-212', description: 'Muted pink with a grey undertone.', sortOrder: 193 },
  { name: 'Caramel Latte', hex: '#B77A4E', category: 'warm', finish: 'satin', code: 'SWP-213', description: 'Sweet brown with a golden hint.', sortOrder: 194 },
  { name: 'Chili Spice', hex: '#B5452F', category: 'warm', finish: 'gloss', code: 'SWP-214', description: 'Red and orange mix for a bold wall.', sortOrder: 195 },
  { name: 'Honey Cream', hex: '#F6D89B', category: 'warm', finish: 'matte', code: 'SWP-215', description: 'Pale yellow and cream mix for sunny rooms.', sortOrder: 196 },
  { name: 'Berry Wine', hex: '#7C3A56', category: 'warm', finish: 'gloss', code: 'SWP-216', description: 'Red and purple mix with a deep shine.', sortOrder: 197 },
  { name: 'Copper Rose', hex: '#B87A6A', category: 'warm', finish: 'metallic', code: 'SWP-217', description: 'Warm metallic blend of rose and copper.', sortOrder: 198 },
  { name: 'Sage Green', hex: '#A8B79A', category: 'cool', finish: 'matte', code: 'SWP-301', description: 'Soft herbal green for restful rooms.', sortOrder: 210 },
  { name: 'Olive Grove', hex: '#7A8450', category: 'cool', finish: 'matte', code: 'SWP-302', description: 'Mature olive green.', sortOrder: 220 },
  { name: 'Forest Fern', hex: '#45604A', category: 'cool', finish: 'matte', code: 'SWP-303', description: 'Deep woodland green.', sortOrder: 230 },
  { name: 'Mint Whisper', hex: '#CFE5D6', category: 'cool', finish: 'matte', code: 'SWP-304', description: 'Pale mint that keeps a room airy.', sortOrder: 240 },
  { name: 'Eucalyptus', hex: '#8FB4A8', category: 'cool', finish: 'satin', code: 'SWP-305', description: 'Grey green with a calm spa feel.', sortOrder: 250 },
  { name: 'Teal Tide', hex: '#2F6F73', category: 'cool', finish: 'satin', code: 'SWP-306', description: 'Blue green for a strong feature wall.', sortOrder: 260 },
  { name: 'Deep Ocean', hex: '#24435C', category: 'cool', finish: 'gloss', code: 'SWP-307', description: 'Dark blue with a polished finish.', sortOrder: 270 },
  { name: 'Powder Blue', hex: '#BFD3E3', category: 'cool', finish: 'matte', code: 'SWP-308', description: 'Light sky blue for childrens rooms.', sortOrder: 280 },
  { name: 'Denim Dusk', hex: '#3C5573', category: 'cool', finish: 'gloss', code: 'SWP-309', description: 'Denim blue with a glossy depth.', sortOrder: 290 },
  { name: 'Lavender Mist', hex: '#C9BEDC', category: 'cool', finish: 'matte', code: 'SWP-310', description: 'Soft lilac for bedrooms.', sortOrder: 300 },
  { name: 'Midnight Navy', hex: '#1D2740', category: 'cool', finish: 'gloss', code: 'SWP-311', description: 'Almost black navy for dramatic walls.', sortOrder: 310 },
  { name: 'Aqua Mist', hex: '#A9D6D0', category: 'cool', finish: 'matte', code: 'SWP-312', description: 'Light blue and green mix for airy rooms.', sortOrder: 311 },
  { name: 'Lagoon Blue', hex: '#2E8E9E', category: 'cool', finish: 'satin', code: 'SWP-313', description: 'Bright blue and green mix with a fresh look.', sortOrder: 312 },
  { name: 'Periwinkle Dusk', hex: '#8E9BD1', category: 'cool', finish: 'matte', code: 'SWP-314', description: 'Blue and lilac mix for calm bedrooms.', sortOrder: 313 },
  { name: 'Wisteria Bloom', hex: '#A98BC4', category: 'cool', finish: 'satin', code: 'SWP-315', description: 'Purple and blue mix with a soft finish.', sortOrder: 314 },
  { name: 'Sea Glass', hex: '#7FB7A4', category: 'cool', finish: 'satin', code: 'SWP-316', description: 'Green and blue mix with a coastal feel.', sortOrder: 315 },
  { name: 'Blue Spruce', hex: '#4F7C8A', category: 'cool', finish: 'matte', code: 'SWP-317', description: 'Blue grey mix for a quiet study.', sortOrder: 316 },
  { name: 'Juniper Berry', hex: '#3E6B5C', category: 'cool', finish: 'matte', code: 'SWP-318', description: 'Deep green and blue mix for feature walls.', sortOrder: 317 },
  { name: 'Pistachio Cream', hex: '#DDE3B5', category: 'cool', finish: 'matte', code: 'SWP-319', description: 'Yellow and green mix with a soft pastel tone.', sortOrder: 318 },
];
