import { isInAnyZone, publishCoord, roundCoord } from '../../lib/travel/privacy'
import { groupIntoStops, type Placed, type StopDraft } from '../../lib/travel/stops'
import {
  TravelDataError,
  type Album,
  type LngLat,
  type Photo,
  type Stop,
  type TravelData,
} from '../../lib/travel/types'
import type { AlbumSettings, BuildInput, PlaceOverride, RawPhoto, Uploaded } from './types'

interface Candidate {
  readonly raw: RawPhoto
  readonly settings: AlbumSettings
  readonly where: PlaceOverride
  readonly upload: Uploaded
}

interface AlbumBuild {
  readonly album: Album
  readonly stops: readonly Stop[]
  readonly photos: readonly Photo[]
}

/** An override replaces the photo's own location entirely. A photo with no coord, country or place is unplaced. */
function locate(raw: RawPhoto, input: BuildInput): PlaceOverride | null {
  const override = input.placeOverrides[raw.id]
  if (override) return override
  if (!raw.coord || !raw.country || !raw.place) return null
  return { coord: raw.coord, country: raw.country, place: raw.place }
}

function toCandidate(raw: RawPhoto, input: BuildInput): Candidate | null {
  const settings = input.albums.find((a) => a.albumName === raw.albumName)
  const upload = input.uploaded[raw.id]
  const where = locate(raw, input)
  return settings && upload && where ? { raw, settings, where, upload } : null
}

const isValidZone = (zone: BuildInput['zones'][number]): boolean =>
  zone.center.every(Number.isFinite) && Number.isFinite(zone.radiusM) && zone.radiusM > 0

/** A zone that cannot match anything would fail open: every photo in it would be published where it was taken. */
function assertZones(input: BuildInput): void {
  const bad = input.zones.findIndex((zone) => !isValidZone(zone))
  if (bad !== -1) {
    throw new TravelDataError(
      `private zone ${bad + 1} is invalid: it needs a finite centre and a positive, finite radius in metres.`,
    )
  }
}

function assertCityCentre(centre: LngLat, input: BuildInput): void {
  if (isInAnyZone(centre, input.zones)) {
    throw new TravelDataError(
      `The city centre for "${input.home.name}" lies inside a private zone. Move the home coordinate or the zone.`,
    )
  }
}

/** A stop centre is a mean, so it can land inside a zone even when no photo did. */
function safeCentre(draft: StopDraft, input: BuildInput, cityCentre: LngLat): Pick<Stop, 'center' | 'pinned'> {
  if (isInAnyZone(draft.center, input.zones)) return { center: cityCentre, pinned: true }
  return { center: draft.center, pinned: draft.pinned }
}

function toStop(draft: StopDraft, slug: string, n: number, input: BuildInput, cityCentre: LngLat): Stop {
  return {
    id: `${slug}-${n}`,
    albumSlug: slug,
    name: draft.name,
    country: draft.country,
    start: draft.start,
    end: draft.end,
    photoIds: draft.photoIds,
    ...safeCentre(draft, input, cityCentre),
  }
}

function toPhoto(c: Candidate, placed: Placed, stopId: string, input: BuildInput): Photo {
  const { raw, upload } = c
  return {
    id: raw.id,
    albumSlug: c.settings.slug,
    stopId,
    sources: upload.sources,
    width: raw.width,
    height: raw.height,
    placeholder: upload.placeholder,
    takenAt: raw.takenAt,
    coord: placed.coord,
    pinned: placed.pinned,
    country: c.where.country,
    place: placed.place,
    hero: input.heroIds.has(raw.id),
    caption: raw.caption,
  }
}

/** Where a photo is published. A pinned photo takes the city's name as well as its centre: its own place name could name the private spot. */
function toPlaced(c: Candidate, input: BuildInput, cityCentre: LngLat): Placed {
  const { coord, pinned } = publishCoord(c.where.coord, input.zones, cityCentre)
  const place = pinned ? input.home.name : c.where.place
  return { id: c.raw.id, takenAt: c.raw.takenAt, coord, pinned, country: c.where.country, place }
}

function buildAlbum(settings: AlbumSettings, members: readonly Candidate[], input: BuildInput, cityCentre: LngLat): AlbumBuild {
  const placed = new Map<string, Placed>(members.map((c) => [c.raw.id, toPlaced(c, input, cityCentre)]))
  const byId = new Map(members.map((c) => [c.raw.id, c]))
  const stops = groupIntoStops([...placed.values()]).map((d, i) => toStop(d, settings.slug, i + 1, input, cityCentre))
  const photos = stops.flatMap((stop) =>
    stop.photoIds.map((id) => toPhoto(byId.get(id)!, placed.get(id)!, stop.id, input)),
  )
  const album: Album = {
    slug: settings.slug,
    title: settings.albumName,
    start: stops[0].start,
    end: stops[stops.length - 1].end,
    days: settings.days,
    hasRoute: settings.hasRoute,
    order: settings.order,
    countries: [...new Set(stops.map((s) => s.country))].sort(),
    stopIds: stops.map((s) => s.id),
  }
  return { album, stops, photos }
}

const byOrder = (a: AlbumSettings, b: AlbumSettings): number => a.order - b.order || a.slug.localeCompare(b.slug)

/**
 * Builds the published data. Every coordinate in the result is rounded and outside
 * every private zone, except the city centre used for pinning.
 * `unplaced` lists photos left out: no location, country or place, no album settings, or no upload.
 */
export function buildTravelData(input: BuildInput): { readonly data: TravelData; readonly unplaced: readonly RawPhoto[] } {
  assertZones(input)
  const cityCentre = roundCoord(input.home.coord)
  assertCityCentre(cityCentre, input)

  const candidates = input.raw.map((raw) => toCandidate(raw, input))
  const kept = candidates.filter((c): c is Candidate => c !== null)
  const builds = [...input.albums]
    .sort(byOrder)
    .map((settings) => ({ settings, members: kept.filter((c) => c.settings.slug === settings.slug) }))
    .filter((a) => a.members.length > 0)
    .map((a) => buildAlbum(a.settings, a.members, input, cityCentre))

  return {
    data: {
      home: { name: input.home.name, coord: cityCentre },
      albums: builds.map((b) => b.album),
      stops: builds.flatMap((b) => b.stops),
      photos: builds.flatMap((b) => b.photos),
    },
    unplaced: input.raw.filter((_, i) => candidates[i] === null),
  }
}
