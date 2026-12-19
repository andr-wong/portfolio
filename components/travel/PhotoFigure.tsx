import { photoAlt } from '@/lib/travel/atlas'
import type { Photo } from '@/lib/travel/types'

const DEFAULT_SIZES = '(min-width: 900px) 760px, 100vw'

/**
 * Plain <img>, not next/image: photos are pre-sized by the build script and the
 * on-demand optimiser is deliberately not used.
 */
export default function PhotoFigure({ photo, priority = false, sizes = DEFAULT_SIZES }: { photo: Photo; priority?: boolean; sizes?: string }) {
  const largest = photo.sources[photo.sources.length - 1]
  const srcSet = photo.sources.map((s) => `${s.url} ${s.width}w`).join(', ')
  return (
    <figure className="tv-figure">
      {/* eslint-disable-next-line @next/next/no-img-element -- photos are pre-sized by the build script; the on-demand optimiser is deliberately not used */}
      <img
        src={largest.url}
        srcSet={srcSet}
        sizes={sizes}
        width={photo.width}
        height={photo.height}
        alt={photoAlt(photo)}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        style={{ backgroundImage: `url("${photo.placeholder}")`, aspectRatio: `${photo.width} / ${photo.height}` }}
      />
      <figcaption>{photo.caption ?? photo.place}</figcaption>
    </figure>
  )
}
