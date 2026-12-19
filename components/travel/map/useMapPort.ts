'use client'

import { useEffect, useState, type RefObject } from 'react'
import type { Camera } from '@/lib/travel/timeline'
import { MapOffError, type CreateMapPort, type MapPort } from './MapPort'
import { mapOffReason, type MapSupportEnv } from './support'

export type MapStatus = 'pending' | 'on' | 'off'

interface MapPortState {
  readonly status: MapStatus
  readonly port: MapPort | null
}

const PENDING: MapPortState = { status: 'pending', port: null }
const OFF: MapPortState = { status: 'off', port: null }

/** A map that has not loaded by then is given up on, and the page stays the plain document. */
export const MAP_LOAD_TIMEOUT_MS = 15_000

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))

/** The adapter's own reasons are logged as they are; anything else is a failure to create the map. */
const reasonOf = (error: unknown): string =>
  error instanceof MapOffError ? error.message : `creation failed: ${messageOf(error)}`

function hasWebgl(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

type AdapterModule = { readonly createMapboxPort: CreateMapPort }

/** Fetches the real adapter when first called, and names a failed download as such. */
export function adapterLoader(importAdapter: () => Promise<AdapterModule>): CreateMapPort {
  return async (...args) => {
    let adapter: AdapterModule
    try {
      adapter = await importAdapter()
    } catch (error) {
      throw new MapOffError(`adapter failed to load: ${messageOf(error)}`)
    }
    return adapter.createMapboxPort(...args)
  }
}

/** The real adapter, fetched only once the map has been decided on. */
const loadMapboxPort = adapterLoader(() => import('./mapboxPort'))

export function readMapEnv(): MapSupportEnv {
  return {
    token: process.env.NEXT_PUBLIC_MAPBOX_TOKEN,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    webgl: hasWebgl(),
  }
}

/** The element and token to start the map with, or why the map stays off. */
function readStart(
  element: HTMLElement | null,
  readEnv: () => MapSupportEnv,
): { readonly element: HTMLElement; readonly token: string } | { readonly off: string } {
  if (!element) return { off: 'no container element' }
  try {
    const env = readEnv()
    const off = mapOffReason(env)
    return off === null && env.token ? { element, token: env.token } : { off: off ?? 'no token' }
  } catch (error) {
    return { off: `could not read the environment: ${messageOf(error)}` }
  }
}

interface MapRun {
  readonly signal: AbortSignal
  /** Ends the run: logs one warning saying why, then reports off. Does nothing once ended. */
  readonly fail: (reason: string) => void
  readonly created: (port: MapPort) => void
  /** Ends the run silently, aborting a creation in progress and destroying the port. */
  readonly release: () => void
}

/** One attempt at a map: its abort signal, its load timeout and its port. */
function mapRun(onOn: (port: MapPort) => void, onOff: () => void): MapRun {
  const controller = new AbortController()
  let port: MapPort | null = null
  let unsubscribe: (() => void) | null = null
  let done = false
  const release = () => {
    done = true
    clearTimeout(timer)
    controller.abort()
    unsubscribe?.()
    unsubscribe = null
    const current = port
    port = null
    try {
      current?.destroy()
    } catch {
      // Already gone; nothing left to release.
    }
  }
  const fail = (reason: string) => {
    if (done) return
    release()
    console.warn(`[travel] map off: ${reason}`)
    onOff()
  }
  const created = (next: MapPort) => {
    if (done) return void next.destroy()
    clearTimeout(timer)
    port = next
    try {
      unsubscribe = next.onFailure(fail)
    } catch (error) {
      return fail(reasonOf(error))
    }
    if (!done) onOn(next)
  }
  const timer = setTimeout(() => fail(`load timed out after ${MAP_LOAD_TIMEOUT_MS / 1000} s`), MAP_LOAD_TIMEOUT_MS)
  return { signal: controller.signal, fail, created, release }
}

interface MapStart {
  readonly element: HTMLElement | null
  readonly create: CreateMapPort
  readonly readEnv: () => MapSupportEnv
  readonly camera: Camera | undefined
  readonly onOn: (port: MapPort) => void
  readonly onOff: () => void
}

/**
 * Starts one map and returns its stop function. Every path to off logs one warning saying why,
 * then calls onOff once. After stop (unmount), nothing is logged and neither callback is called.
 */
function startMap({ element, create, readEnv, camera, onOn, onOff }: MapStart): () => void {
  const run = mapRun(onOn, onOff)
  const start = readStart(element, readEnv)
  if ('off' in start) {
    run.fail(start.off)
    return run.release
  }
  try {
    create(start.element, start.token, run.signal, camera).then(run.created, (error) => run.fail(reasonOf(error)))
  } catch (error) {
    run.fail(reasonOf(error))
  }
  return run.release
}

/**
 * 'pending' until decided; 'off' forever after any failure, with one console warning saying why.
 * Never throws: every failure path ends in 'off' and the page stays the plain document.
 * Without `create`, the real adapter is loaded on demand, in the browser, only when the map is on.
 * `readEnv` exists so tests can supply what jsdom lacks; `camera` is the map's first view.
 * Unmounting aborts a map still loading, so StrictMode's second run never shares the first's map.
 */
export function useMapPort(
  container: RefObject<HTMLElement | null>,
  create?: CreateMapPort,
  readEnv: () => MapSupportEnv = readMapEnv,
  camera?: Camera,
): MapPortState {
  const [state, setState] = useState<MapPortState>(PENDING)

  useEffect(
    () =>
      startMap({
        element: container.current,
        create: create ?? loadMapboxPort,
        readEnv,
        camera,
        onOn: (port) => setState({ status: 'on', port }),
        onOff: () => setState(OFF),
      }),
    // `container`, `create`, `readEnv` and `camera` are read once, when the map starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  return state
}
