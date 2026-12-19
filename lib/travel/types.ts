export type LngLat = readonly [lng: number, lat: number]

export interface PhotoSource {
  readonly width: number
  readonly url: string
}

export interface Photo {
  readonly id: string
  readonly albumSlug: string
  readonly stopId: string
  /** Ascending width, at least one. */
  readonly sources: readonly PhotoSource[]
  readonly width: number
  readonly height: number
  /** Tiny data: URI shown while the photo loads. */
  readonly placeholder: string
  /** ISO 8601. */
  readonly takenAt: string
  /** Already rounded. */
  readonly coord: LngLat
  /** True when moved to the city centre for privacy. */
  readonly pinned: boolean
  /** ISO 3166-1 alpha-2, upper case. */
  readonly country: string
  readonly place: string
  readonly hero: boolean
  readonly caption: string | null
}

export interface Stop {
  readonly id: string
  readonly albumSlug: string
  readonly name: string
  readonly country: string
  readonly start: string
  readonly end: string
  readonly center: LngLat
  readonly pinned: boolean
  /** Date order. */
  readonly photoIds: readonly string[]
}

export interface Album {
  readonly slug: string
  readonly title: string
  readonly start: string
  readonly end: string
  readonly days: number | null
  readonly hasRoute: boolean
  readonly order: number
  readonly countries: readonly string[]
  /** Date order. */
  readonly stopIds: readonly string[]
}

export interface TravelData {
  readonly home: { readonly name: string; readonly coord: LngLat }
  readonly albums: readonly Album[]
  readonly stops: readonly Stop[]
  readonly photos: readonly Photo[]
}

export class TravelDataError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TravelDataError'
  }
}
