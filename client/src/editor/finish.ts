import type { ColorFinish } from '../types'

export interface FinishHighlight {
  composite: 'screen' | 'overlay'
  alpha: number
  /** Flat list of offset, colour pairs, accepted by Konva and Canvas 2D. */
  stops: (number | string)[]
}

/**
 * Matte has no highlight. Satin, gloss and metallic add a soft diagonal sheen
 * over the paint so the finish is visible on the photo.
 */
export const FINISH_HIGHLIGHT: Record<Exclude<ColorFinish, 'matte'>, FinishHighlight> = {
  satin: {
    composite: 'screen',
    alpha: 0.55,
    stops: [0, 'rgba(255,255,255,0.38)', 0.55, 'rgba(255,255,255,0.06)', 1, 'rgba(255,255,255,0)'],
  },
  gloss: {
    composite: 'screen',
    alpha: 0.85,
    stops: [
      0,
      'rgba(255,255,255,0.8)',
      0.28,
      'rgba(255,255,255,0.22)',
      0.46,
      'rgba(255,255,255,0)',
      1,
      'rgba(255,255,255,0)',
    ],
  },
  metallic: {
    composite: 'overlay',
    alpha: 0.9,
    stops: [
      0,
      'rgba(255,255,255,0.85)',
      0.3,
      'rgba(110,110,110,0.25)',
      0.55,
      'rgba(255,255,255,0.7)',
      1,
      'rgba(90,90,90,0.25)',
    ],
  },
}

/** Pattern tile size stays proportional to the image, so the export matches the editor. */
export function patternScaleFor(width: number): number {
  return width > 0 ? width / 600 : 1
}
