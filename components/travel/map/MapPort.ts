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
  /** CSS pixels inside the container. After destroy, the container's top left corner. */
  project(coord: LngLat): { readonly x: number; readonly y: number }
  onCountryClick(cb: (iso: string) => void): () => void
  /** Load error, bad token, context lost. */
  onFailure(cb: (reason: string) => void): () => void
  destroy(): void
}

/**
 * Creates a map inside `container` (in an element of its own, so two maps never share a node)
 * and resolves once it has loaded. On `signal` abort it removes the map and rejects.
 * `camera`, when given, is the first view, so the map never shows a default first.
 */
export type CreateMapPort = (container: HTMLElement, token: string, signal: AbortSignal, camera?: Camera) => Promise<MapPort>

/** A rejection whose message already says why the map is off, ready to log as it is. */
export class MapOffError extends Error {
  constructor(reason: string) {
    super(reason)
    this.name = 'MapOffError'
  }
}
