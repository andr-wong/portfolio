import type { Ref } from 'react'
import type { Photo, Stop } from '@/lib/travel/types'
import { monthYear } from './format'
import PhotoFigure from './PhotoFigure'
import { clamp01 } from './useScrollProgress'

/** Diameter, in CSS pixels, of the photo when it is still a dot on the map. */
const DOT_PX = 14
/** Fully open, the photo fills the viewport. */
export const REVEAL_SIZES = '100vw'
/** Share of the opening over which the dot fades in. */
const FADE_IN = 0.06

export interface Point {
  readonly x: number
  readonly y: number
}

export interface Viewport {
  readonly width: number
  readonly height: number
}

const smoothstep = (t: number): number => t * t * (3 - 2 * t)

/**
 * Transform and opacity for the reveal's lens, a circle `width + height` across centred
 * on the viewport (large enough to cover it). At open = 0 it is a dot at `origin`; at
 * open = 1 it covers the viewport. Driven by `open`, so it follows scroll both ways.
 */
export function revealStyle(origin: Point, viewport: Viewport, open: number): { transform: string; opacity: string } {
  const t = smoothstep(clamp01(open))
  const start = DOT_PX / (viewport.width + viewport.height)
  const scale = start + (1 - start) * t
  const x = (origin.x - viewport.width / 2) * (1 - t)
  const y = (origin.y - viewport.height / 2) * (1 - t)
  const round = (n: number) => Math.round(n * 100) / 100
  return {
    transform: `translate(${round(x)}px, ${round(y)}px) scale(${round(scale * 1e4) / 1e4})`,
    opacity: String(clamp01(open / FADE_IN)),
  }
}

/**
 * One story photo, grown out of its dot. Shown whole (uncropped) when fully open, with a
 * single caption line and the stop's "See all" button. Hidden from assistive technology, as
 * the document carries the same photo, so the button is kept out of the tab order; keyboard users reach the gallery from the
 * document's own button.
 */
export default function PhotoReveal({ photo, stop, lensRef }: { photo: Photo; stop: Stop; lensRef: Ref<HTMLDivElement> }) {
  const caption = [photo.place, monthYear(photo.takenAt), photo.caption].filter(Boolean).join(' · ')
  return (
    <div className="tv-reveal" aria-hidden="true">
      <div className="tv-reveal-lens" ref={lensRef}>
        <div className="tv-reveal-frame">
          <PhotoFigure key={photo.id} photo={photo} priority sizes={REVEAL_SIZES} />
        </div>
      </div>
      <div className="tv-reveal-caption">
        <p>{caption}</p>
        <button type="button" className="tv-seeall" data-gallery={stop.id} tabIndex={-1}>
          See all {stop.photoIds.length} from {stop.name}
        </button>
      </div>
    </div>
  )
}
