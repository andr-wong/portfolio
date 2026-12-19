import {
  TravelDataError,
  type Album,
  type LngLat,
  type Photo,
  type Stop,
  type TravelData,
} from './types'

export const MAX_HEROES_PER_STOP = 5

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

export function albumRoute(album: Album, data: TravelData): readonly LngLat[] {
  if (!album.hasRoute) return []
  const centres = album.stopIds.map((id) => {
    const stop = data.stops.find((s) => s.id === id)
    if (!stop) {
      throw new TravelDataError(`Album ${album.slug} lists unknown stop ${id}`)
    }
    return stop.center
  })
  return [data.home.coord, ...centres, data.home.coord]
}

export function allCountries(data: TravelData): readonly string[] {
  const unique = new Set(data.albums.flatMap((a) => a.countries))
  return [...unique].sort()
}

export function travelCounts(data: TravelData): {
  readonly countries: number
  readonly photos: number
  readonly albums: number
} {
  return {
    countries: allCountries(data).length,
    photos: data.photos.length,
    albums: data.albums.length,
  }
}

export function photoAlt(photo: Photo): string {
  if (photo.caption) return photo.caption
  const month = MONTHS[new Date(photo.takenAt).getUTCMonth()]
  const year = new Date(photo.takenAt).getUTCFullYear()
  return `${photo.place}, ${month} ${year}`
}

export function heroPhotos(stop: Stop, data: TravelData): readonly Photo[] {
  const ids = new Set(stop.photoIds)
  return data.photos
    .filter((p) => ids.has(p.id) && p.hero)
    .sort((a, b) => Date.parse(a.takenAt) - Date.parse(b.takenAt))
    .slice(0, MAX_HEROES_PER_STOP)
}
