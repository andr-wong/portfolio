import type { Zone } from '../../lib/travel/privacy'
import type { LngLat, PhotoSource } from '../../lib/travel/types'

export interface RawPhoto {
  readonly id: string
  readonly albumName: string
  readonly takenAt: string
  readonly coord: LngLat | null
  readonly country: string | null
  readonly place: string | null
  readonly caption: string | null
  readonly width: number
  readonly height: number
}

export interface AlbumSettings {
  readonly albumName: string
  readonly slug: string
  readonly order: number
  readonly hasRoute: boolean
  readonly days: number | null
}

export interface Uploaded {
  readonly sources: readonly PhotoSource[]
  readonly placeholder: string
}

export interface PlaceOverride {
  readonly coord: LngLat
  readonly country: string
  readonly place: string
}

export interface BuildInput {
  readonly raw: readonly RawPhoto[]
  readonly albums: readonly AlbumSettings[]
  readonly zones: readonly Zone[]
  readonly home: { readonly name: string; readonly coord: LngLat }
  readonly heroIds: ReadonlySet<string>
  readonly placeOverrides: Readonly<Record<string, PlaceOverride>>
  readonly uploaded: Readonly<Record<string, Uploaded>>
}
