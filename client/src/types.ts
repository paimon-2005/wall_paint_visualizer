export interface PublicUser {
  id: string
  name: string
  email: string
  role: 'user' | 'admin'
}

export interface WallPoint {
  x: number
  y: number
}

export type WallTool = 'brush' | 'polygon'
export type EditorTool = WallTool | 'select'

export interface WallSelection {
  tool: WallTool
  points: WallPoint[]
  /** Brush radius as a fraction of the image width. */
  brushSize?: number
  /** Per-wall paint. A missing field falls back to the project paint settings. */
  colorId?: string | null
  patternId?: string | null
  blendMode?: BlendMode
  opacity?: number
  patternOpacity?: number
  finish?: ColorFinish
}

export interface WallPaint {
  colorId: string | null
  patternId: string | null
  blendMode: BlendMode
  opacity: number
  patternOpacity: number
  finish: ColorFinish
}

export interface ProjectImage {
  url: string
  width: number
  height: number
  mimeType: string
  sizeBytes: number
  format: 'jpeg' | 'png'
}

export type ColorFinish = 'matte' | 'satin' | 'gloss' | 'metallic'
export type BlendMode = 'multiply' | 'overlay'
export type ColorCategory = 'neutral' | 'warm' | 'cool'

export interface Project {
  id: string
  name: string
  image: ProjectImage
  walls: WallSelection[]
  colorId: string | null
  patternId: string | null
  finish: ColorFinish
  opacity: number
  patternOpacity: number
  blendMode: BlendMode
  createdAt: string
  updatedAt: string
}

export interface ColorItem {
  id: string
  name: string
  hex: string
  category: ColorCategory
  finish: ColorFinish
  code?: string
  description?: string
  isActive?: boolean
  sortOrder?: number
}

export type PatternCategory = 'textile' | 'geometric' | 'floral' | 'stone' | 'wood' | 'brick' | 'abstract'

export interface PatternItem {
  id: string
  name: string
  slug: string
  category: PatternCategory
  description?: string
  imageUrl: string
  thumbnailUrl?: string
  isActive?: boolean
  sortOrder?: number
}

export interface UploadResult {
  url: string
  width: number
  height: number
  mimeType: string
  sizeBytes: number
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface Favourites {
  colors: ColorItem[]
  patterns: PatternItem[]
}

export type FeedbackStatus = 'new' | 'reviewed' | 'resolved'

export interface FeedbackItem {
  id: string
  user: string | { id?: string; name?: string; email?: string } | null
  message: string
  rating: number
  status: FeedbackStatus
  createdAt: string
  updatedAt: string
}

export interface AppSettings {
  siteName: string
  maxUploadSizeMb: number
  defaultFinish: ColorFinish
  defaultPatternOpacity: number
  allowRegistration: boolean
  enableAnalytics: boolean
}

export interface AnalyticsSummary {
  totals: {
    users: number
    projects: number
    colours: number
    patterns: number
    events: number
    feedbackOpen: number
  }
  eventsByType: { type: string; count: number }[]
  daily: { date: string; count: number }[]
  topColours: { colorId: string; name: string; hex: string; count: number }[]
}
