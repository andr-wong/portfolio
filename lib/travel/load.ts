import raw from '../../content/travel/travel.json'
import { parseTravelData } from './schema'
import type { Album, TravelData } from './types'

let cached: TravelData | undefined

/** Parses content/travel/travel.json once. Throws TravelDataError if it is invalid. */
export function getTravelData(): TravelData {
  cached ??= parseTravelData(raw)
  return cached
}

/** Album slugs in album order. */
export function getAlbumSlugs(): readonly string[] {
  return getTravelData().albums.map((album) => album.slug)
}

export function getAlbum(slug: string): Album | undefined {
  return getTravelData().albums.find((album) => album.slug === slug)
}
