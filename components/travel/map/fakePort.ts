import type { Camera } from '@/lib/travel/timeline'
import type { LngLat } from '@/lib/travel/types'
import type { CreateMapPort, MapPort, MapView } from './MapPort'

export type FakePort = MapPort & {
  readonly calls: readonly unknown[]
  fail(reason: string): void
  clickCountry(iso: string): void
}

/** In-memory MapPort for tests. Every call is recorded as `[name, ...args]`. */
export function createFakePort(): FakePort {
  const calls: unknown[] = []
  const clickListeners = new Set<(iso: string) => void>()
  const failListeners = new Set<(reason: string) => void>()
  const subscribe = <T>(set: Set<(v: T) => void>, cb: (v: T) => void) => {
    set.add(cb)
    return () => {
      set.delete(cb)
    }
  }
  return {
    calls,
    setCamera: (camera: Camera) => void calls.push(['setCamera', camera]),
    setView: (view: MapView) => void calls.push(['setView', view]),
    setSpin: (on: boolean) => void calls.push(['setSpin', on]),
    project: (coord: LngLat) => ({ x: coord[0], y: coord[1] }),
    onCountryClick: (cb) => subscribe(clickListeners, cb),
    onFailure: (cb) => subscribe(failListeners, cb),
    destroy: () => void calls.push(['destroy']),
    fail: (reason) => [...failListeners].forEach((cb) => cb(reason)),
    clickCountry: (iso) => [...clickListeners].forEach((cb) => cb(iso)),
  }
}

export interface CreateCall {
  readonly container: HTMLElement
  readonly token: string
  readonly signal: AbortSignal
  readonly camera: Camera | undefined
}

export interface DeferredCreate {
  readonly create: CreateMapPort
  readonly calls: readonly CreateCall[]
  /** Settles the `n`th creation (from 0) with `port`. */
  resolve(n: number, port: MapPort): void
}

/**
 * A CreateMapPort for tests that stays pending until told, and, like the real
 * adapter, rejects as soon as its signal aborts. Every call is recorded.
 */
export function deferredCreate(): DeferredCreate {
  const calls: CreateCall[] = []
  const resolvers: ((port: MapPort) => void)[] = []
  const create: CreateMapPort = (container, token, signal, camera) => {
    calls.push({ container, token, signal, camera })
    return new Promise<MapPort>((resolve, reject) => {
      resolvers.push(resolve)
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    })
  }
  return { create, calls, resolve: (n, port) => resolvers[n](port) }
}
