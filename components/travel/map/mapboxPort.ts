import type { GeoJSONSource, Map as MapboxMap, MapMouseEvent, MapOptions } from 'mapbox-gl'
import { ZOOM, type Camera } from '@/lib/travel/timeline'
import type { LngLat } from '@/lib/travel/types'
import { MapOffError, type CreateMapPort, type MapPort, type MapView } from './MapPort'
import {
  cameraOptions,
  describeMapError,
  dotsData,
  errorStatus,
  isFatalMapError,
  pulseAt,
  routesData,
  sameCamera,
  viewChanges,
} from './mapboxView'
import { activeDotFilter, LAYER, litCountryFilter, routeTrim, SOURCE, travelStyle } from './style'

// The only file that names the map library. Everything else uses MapPort, and
// takes the style's types from here so they stay type-only imports.
export type {
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  SourceSpecification,
  StyleSpecification,
} from 'mapbox-gl'

/** Degrees of longitude the globe turns per second while spinning. */
const SPIN_DEG_PER_S = 3

interface Loop {
  start(): void
  stop(): void
}

/** A requestAnimationFrame loop that runs `frame(now, dt)` until stopped. */
function frameLoop(frame: (now: number, dtMs: number) => void): Loop {
  let id: number | null = null
  let last = 0
  const tick = (now: number) => {
    frame(now, last === 0 ? 0 : now - last)
    last = now
    id = requestAnimationFrame(tick)
  }
  return {
    start() {
      if (id !== null) return
      last = 0
      id = requestAnimationFrame(tick)
    },
    stop() {
      if (id !== null) cancelAnimationFrame(id)
      id = null
    },
  }
}

function applyView(map: MapboxMap, prev: MapView | null, next: MapView): void {
  const changed = viewChanges(prev, next)
  if (changed.routes) map.getSource<GeoJSONSource>(SOURCE.routes)?.setData(routesData(next.routes))
  if (changed.dots) map.getSource<GeoJSONSource>(SOURCE.dots)?.setData(dotsData(next.dots))
  if (changed.countries) map.setFilter(LAYER.countries, litCountryFilter(next.countries))
  if (changed.progress) map.setPaintProperty(LAYER.routes, 'line-trim-offset', routeTrim(next.routeProgress))
  if (changed.active) map.setFilter(LAYER.pulse, activeDotFilter(next.activeDotId))
}

interface Motion {
  readonly pulse: Loop
  readonly spin: Loop
  readonly unwire: () => void
}

/**
 * The active dot's pulse and the globe's spin, which pauses while the visitor
 * drags. `cameraMoved` is told whenever the camera moves without setCamera.
 */
function wireMotion(map: MapboxMap, cameraMoved: () => void): Motion {
  let dragging = false
  const pulse = frameLoop((now) => {
    const { radius, opacity } = pulseAt(now)
    map.setPaintProperty(LAYER.pulse, 'circle-radius', radius)
    map.setPaintProperty(LAYER.pulse, 'circle-opacity', opacity)
  })
  const spin = frameLoop((_now, dt) => {
    if (dragging || dt === 0) return
    const center = map.getCenter()
    map.jumpTo({ center: [center.lng - (SPIN_DEG_PER_S * dt) / 1000, center.lat] })
    cameraMoved()
  })
  const onDragStart = () => {
    dragging = true
    cameraMoved()
  }
  const onDragEnd = () => {
    dragging = false
  }
  map.on('dragstart', onDragStart)
  map.on('dragend', onDragEnd)
  const unwire = () => {
    pulse.stop()
    spin.stop()
    map.off('dragstart', onDragStart)
    map.off('dragend', onDragEnd)
  }
  return { pulse, spin, unwire }
}

/** Calls every listener with the ISO code of a clicked lit country. */
function wireCountryClicks(map: MapboxMap, clicks: Set<(iso: string) => void>): () => void {
  const onClick = (event: MapMouseEvent) => {
    // The library types features with GeoJSON types it does not ship, so read the property structurally.
    const feature = event.features?.[0] as { properties?: Record<string, unknown> | null } | undefined
    const iso = feature?.properties?.iso_3166_1
    if (typeof iso === 'string') clicks.forEach((cb) => cb(iso))
  }
  map.on('click', LAYER.countries, onClick)
  return () => void map.off('click', LAYER.countries, onClick)
}

const subscribe = <T>(set: Set<(value: T) => void>, cb: (value: T) => void) => {
  set.add(cb)
  return () => void set.delete(cb)
}

/** Wraps a loaded map. `failures` belongs to the loader, which watches the map's errors. `element` is the map's own. */
function wrapMap(map: MapboxMap, element: HTMLElement, failures: Failures): MapPort {
  const clicks = new Set<(iso: string) => void>()
  let view: MapView | null = null
  let camera: Camera | null = null
  let destroyed = false
  const motion = wireMotion(map, () => (camera = null))
  const unwireClicks = wireCountryClicks(map, clicks)

  return {
    setCamera(next) {
      if (destroyed || sameCamera(camera, next)) return
      camera = next
      map.jumpTo(cameraOptions(next))
    },
    setView(next) {
      if (destroyed) return
      applyView(map, view, next)
      view = next
      if (next.activeDotId === null) motion.pulse.stop()
      else motion.pulse.start()
    },
    setSpin(on) {
      if (destroyed) return
      if (on) motion.spin.start()
      else motion.spin.stop()
    },
    project(coord: LngLat) {
      if (destroyed) return { x: 0, y: 0 }
      const point = map.project([coord[0], coord[1]])
      return { x: point.x, y: point.y }
    },
    onCountryClick: (cb) => subscribe(clicks, cb),
    onFailure(cb) {
      const reason = failures.reason
      if (reason !== null) queueMicrotask(() => failures.listeners.has(cb) && cb(reason))
      return subscribe(failures.listeners, cb)
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      motion.unwire()
      unwireClicks()
      clicks.clear()
      failures.listeners.clear()
      map.remove()
      element.remove()
    },
  }
}

/**
 * The canvas is decoration: the page carries the same content as text. Hide only the
 * canvas from assistive technology and the tab order; the attribution and logo controls
 * stay visible, clickable and focusable, as Mapbox requires.
 */
export function hideCanvasFromAssistiveTech(canvas: HTMLElement): void {
  canvas.setAttribute('aria-hidden', 'true')
  canvas.setAttribute('tabindex', '-1')
}

/**
 * Page scroll drives the story, so the wheel never zooms the map. The globe
 * can still be dragged to turn it. The camera is set by the page.
 */
const INTERACTION: Readonly<Partial<MapOptions>> = {
  scrollZoom: false,
  boxZoom: false,
  doubleClickZoom: false,
  keyboard: false,
  touchPitch: false,
  pitchWithRotate: false,
}

/** Where the map starts when the page gives no camera. */
const DEFAULT_VIEW: Readonly<Partial<MapOptions>> = { center: [0, 20], zoom: ZOOM.globe }

const CONTEXT_LOST = 'WebGL context lost'

/** Failures after load: the first reason, kept for late subscribers, and who to tell. */
interface Failures {
  reason: string | null
  readonly listeners: Set<(reason: string) => void>
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))

const abortError = (signal: AbortSignal): unknown => signal.reason ?? new DOMException('Aborted', 'AbortError')

async function loadLibrary(): Promise<typeof import('mapbox-gl').default> {
  try {
    const [{ default: mapboxgl }] = await Promise.all([import('mapbox-gl'), import('mapbox-gl/dist/mapbox-gl.css')])
    return mapboxgl
  } catch (error) {
    throw new MapOffError(`adapter failed to load: ${messageOf(error)}`)
  }
}

/**
 * The map's own element inside `container`. Mapbox styles and, on remove, unstyles the element it
 * is given, so two maps in one container (React StrictMode runs effects twice in development)
 * must never share one.
 */
function mapElement(container: HTMLElement): HTMLElement {
  const element = document.createElement('div')
  element.style.width = '100%'
  element.style.height = '100%'
  container.append(element)
  return element
}

/**
 * Resolves with the port once the style has loaded. Before that, a fatal error, a lost context or
 * `signal` aborting removes the map and its element and rejects. Afterwards, a rejected token or a
 * lost context is reported through onFailure. Every error that ends nothing is logged.
 */
function whenLoaded(map: MapboxMap, element: HTMLElement, signal: AbortSignal): Promise<MapPort> {
  const failures: Failures = { reason: null, listeners: new Set() }
  const fail = (reason: string) => {
    if (failures.reason !== null) return
    failures.reason = reason
    ;[...failures.listeners].forEach((cb) => cb(reason))
  }
  let loaded = false

  return new Promise<MapPort>((resolve, reject) => {
    let settled = false
    const settle = () => {
      settled = true
      signal.removeEventListener('abort', onAbort)
    }
    const stop = (error: unknown) => {
      if (settled) return
      settle()
      map.remove()
      element.remove()
      reject(error)
    }
    const onAbort = () => stop(abortError(signal))
    signal.addEventListener('abort', onAbort, { once: true })
    map.on('error', (event) => {
      const status = errorStatus(event.error)
      const detail = describeMapError(event.error)
      // A failed tile or glyph request carries its tile; the library's types do not declare it.
      const fromTile = (event as { tile?: unknown }).tile !== undefined
      if (!isFatalMapError({ loaded, status, fromTile })) console.warn(`[travel] map: ${detail} (not fatal)`)
      else if (loaded) fail(`error after load: ${detail}`)
      else stop(new MapOffError(`error before load: ${detail}`))
    })
    map.on('webglcontextlost', () => (loaded ? fail(CONTEXT_LOST) : stop(new MapOffError(CONTEXT_LOST))))
    map.once('load', () => {
      if (settled) return
      settle()
      loaded = true
      resolve(wrapMap(map, element, failures))
    })
  })
}

/** Loads the map library and its stylesheet, then builds the map; see CreateMapPort and whenLoaded. */
export const createMapboxPort: CreateMapPort = async (container, token, signal, camera) => {
  const mapboxgl = await loadLibrary()
  if (signal.aborted) throw abortError(signal)
  const element = mapElement(container)
  const view = camera ? cameraOptions(camera) : DEFAULT_VIEW
  let map: MapboxMap
  try {
    map = new mapboxgl.Map({ ...INTERACTION, ...view, container: element, accessToken: token, style: travelStyle() })
  } catch (error) {
    element.remove()
    throw new MapOffError(`creation failed: ${messageOf(error)}`)
  }
  hideCanvasFromAssistiveTech(map.getCanvas())
  return whenLoaded(map, element, signal)
}
