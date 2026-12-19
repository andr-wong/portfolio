import type { LngLat } from '@/lib/travel/types'
import type { Camera } from '@/lib/travel/timeline'

export interface MapView {
  /** Lit countries, ISO alpha-2. */
  readonly countries: readonly string[]
  readonly routes: readonly (readonly LngLat[])[]
  /** 0..1, applied to every route. */
  readonly routeProgress: number
  readonly dots: readonly { readonly id: string; readonly coord: LngLat }[]
  /** The pulsing dot. */
  readonly activeDotId: string | null
}

export interface MapPort {
  setCamera(camera: Camera): void
  setView(view: MapView): void
  setSpin(on: boolean): void
  /** CSS pixels inside the container. */
  project(coord: LngLat): { readonly x: number; readonly y: number }
  onCountryClick(cb: (iso: string) => void): () => void
  /** Load error, bad token, context lost. */
  onFailure(cb: (reason: string) => void): () => void
  destroy(): void
}

export type CreateMapPort = (container: HTMLElement, token: string) => Promise<MapPort>
