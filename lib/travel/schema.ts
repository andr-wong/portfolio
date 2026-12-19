import { z } from 'zod'
import { COORD_DECIMALS, roundCoord } from './privacy'
import { TravelDataError, type LngLat, type TravelData } from './types'

export { TravelDataError } from './types'

/** Published coordinates are rounded, so an exact one in the file means it skipped the build. */
const lngLat = z
  .tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)])
  .refine((c) => {
    const rounded = roundCoord(c as LngLat)
    return rounded[0] === c[0] && rounded[1] === c[1]
  }, `must have at most ${COORD_DECIMALS} decimal places`)
const country = z.string().regex(/^[A-Z]{2}$/, 'must be an upper-case ISO 3166-1 alpha-2 code')

const photoSchema = z.object({
  id: z.string().min(1),
  albumSlug: z.string().min(1),
  stopId: z.string().min(1),
  sources: z
    .array(z.object({ width: z.number().positive(), url: z.string().min(1) }))
    .min(1)
    .refine((list) => list.every((s, i) => i === 0 || s.width > list[i - 1].width), 'must be in strictly ascending width order'),
  width: z.number().positive(),
  height: z.number().positive(),
  placeholder: z.string(),
  takenAt: z.string().min(1),
  coord: lngLat,
  pinned: z.boolean(),
  country,
  place: z.string(),
  hero: z.boolean(),
  caption: z.string().nullable(),
})

const stopSchema = z.object({
  id: z.string().min(1),
  albumSlug: z.string().min(1),
  name: z.string(),
  country,
  start: z.string().min(1),
  end: z.string().min(1),
  center: lngLat,
  pinned: z.boolean(),
  photoIds: z.array(z.string()),
})

const albumSchema = z.object({
  slug: z.string().min(1),
  title: z.string(),
  start: z.string().min(1),
  end: z.string().min(1),
  days: z.number().nullable(),
  hasRoute: z.boolean(),
  order: z.number(),
  countries: z.array(country),
  stopIds: z.array(z.string()),
})

const travelDataSchema = z.object({
  home: z.object({ name: z.string(), coord: lngLat }),
  albums: z.array(albumSchema),
  stops: z.array(stopSchema),
  photos: z.array(photoSchema),
})

const ID_KEYS: Record<string, string> = { albums: 'slug', stops: 'id', photos: 'id' }

/** Names the record a zod issue points at, e.g. `photos "p1"`. */
function describeLocation(input: unknown, path: readonly PropertyKey[]): string {
  const [collection, index] = path
  const idKey = typeof collection === 'string' ? ID_KEYS[collection] : undefined
  if (!idKey || typeof index !== 'number') return path.map(String).join('.')
  const list = (input as Record<string, unknown> | null)?.[collection as string]
  const record = Array.isArray(list) ? (list[index] as Record<string, unknown> | undefined) : undefined
  const id = record?.[idKey]
  const rest = path.slice(2).map(String).join('.')
  return `${String(collection)} "${String(id ?? index)}"${rest ? ` at ${rest}` : ''}`
}

function findDuplicates(ids: readonly string[]): string[] {
  const seen = new Set<string>()
  return ids.filter((id) => (seen.has(id) ? true : (seen.add(id), false)))
}

function crossReferenceProblems(data: z.infer<typeof travelDataSchema>): string[] {
  const photoIds = new Set(data.photos.map((p) => p.id))
  const stopIds = new Set(data.stops.map((s) => s.id))
  const problems: string[] = []

  for (const id of findDuplicates(data.photos.map((p) => p.id))) problems.push(`duplicate photo id "${id}"`)
  for (const id of findDuplicates(data.stops.map((s) => s.id))) problems.push(`duplicate stop id "${id}"`)
  for (const slug of findDuplicates(data.albums.map((a) => a.slug))) problems.push(`duplicate album slug "${slug}"`)

  for (const stop of data.stops) {
    for (const id of stop.photoIds) {
      if (!photoIds.has(id)) problems.push(`stop "${stop.id}" lists photo "${id}" which does not exist`)
    }
  }
  for (const album of data.albums) {
    for (const id of album.stopIds) {
      if (!stopIds.has(id)) problems.push(`album "${album.slug}" lists stop "${id}" which does not exist`)
    }
  }
  problems.push(...linkProblems(data), ...dateProblems(data))
  return problems
}

/** Every photo/stop/album reference must resolve, and be listed back by its parent. */
function linkProblems(data: z.infer<typeof travelDataSchema>): string[] {
  const stopsById = new Map(data.stops.map((s) => [s.id, s]))
  const albumsBySlug = new Map(data.albums.map((a) => [a.slug, a]))
  const problems: string[] = []

  for (const photo of data.photos) {
    const stop = stopsById.get(photo.stopId)
    if (!stop) problems.push(`photo "${photo.id}" names stop "${photo.stopId}" which does not exist`)
    else if (!stop.photoIds.includes(photo.id)) {
      problems.push(`photo "${photo.id}" is not listed by its stop "${stop.id}"`)
    } else if (stop.albumSlug !== photo.albumSlug) {
      problems.push(`photo "${photo.id}" names album "${photo.albumSlug}" but its stop "${stop.id}" is in "${stop.albumSlug}"`)
    }
    if (!albumsBySlug.has(photo.albumSlug)) {
      problems.push(`photo "${photo.id}" names album "${photo.albumSlug}" which does not exist`)
    }
  }
  for (const stop of data.stops) {
    const album = albumsBySlug.get(stop.albumSlug)
    if (!album) problems.push(`stop "${stop.id}" names album "${stop.albumSlug}" which does not exist`)
    else if (!album.stopIds.includes(stop.id)) {
      problems.push(`stop "${stop.id}" is not listed by its album "${album.slug}"`)
    }
  }
  return problems
}

const isValidDate = (value: string): boolean => !Number.isNaN(Date.parse(value))

function dateProblems(data: z.infer<typeof travelDataSchema>): string[] {
  const problems: string[] = []
  const check = (label: string, field: string, value: string) => {
    if (!isValidDate(value)) problems.push(`${label}: ${field} "${value}" is not a valid date`)
  }
  for (const p of data.photos) check(`photo "${p.id}"`, 'takenAt', p.takenAt)
  for (const s of data.stops) {
    check(`stop "${s.id}"`, 'start', s.start)
    check(`stop "${s.id}"`, 'end', s.end)
  }
  for (const a of data.albums) {
    check(`album "${a.slug}"`, 'start', a.start)
    check(`album "${a.slug}"`, 'end', a.end)
  }
  return problems
}

export function parseTravelData(input: unknown): TravelData {
  const result = travelDataSchema.safeParse(input)
  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `${describeLocation(input, issue.path)}: ${issue.message}`,
    )
    throw new TravelDataError(`Invalid travel data:\n${lines.join('\n')}`)
  }
  const problems = crossReferenceProblems(result.data)
  if (problems.length > 0) {
    throw new TravelDataError(`Invalid travel data:\n${problems.join('\n')}`)
  }
  return result.data
}
