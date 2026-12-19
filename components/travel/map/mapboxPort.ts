import type { GeoJSONSource, Map as MapboxMap, MapMouseEvent, MapOptions } from 'mapbox-gl'
import { ZOOM, type Camera } from '@/lib/travel/timeline'
import type { LngLat } from '@/lib/travel/types'
import type { CreateMapPort, MapPort, MapView } from './MapPort'
import {
  cameraOptions,
  dotsData,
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

function errorStatus(error: unknown): number | undefined {
  const status = (error as { status?: unknown } | null)?.status
  return typeof status === 'number' ? status : undefined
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

/** Wraps a loaded map. `failures` and `failure` belong to the loader, which watches the map's errors. */
function wrapMap(map: MapboxMap, failures: Set<(reason: string) => void>, failure: () => string | null): MapPort {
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
      const point = map.project([coord[0], coord[1]])
      return { x: point.x, y: point.y }
    },
    onCountryClick: (cb) => subscribe(clicks, cb),
    onFailure(cb) {
      const reason = failure()
      if (reason !== null) queueMicrotask(() => failures.has(cb) && cb(reason))
      return subscribe(failures, cb)
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      motion.unwire()
      unwireClicks()
      clicks.clear()
      failures.clear()
      map.remove()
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
  center: [0, 20],
  zoom: ZOOM.globe,
  scrollZoom: false,
  boxZoom: false,
  doubleClickZoom: false,
  keyboard: false,
  touchPitch: false,
  pitchWithRotate: false,
}

/**
 * Loads the map library and its stylesheet, then resolves once the style has
 * loaded. Rejects (and removes the map) on any error before that. Afterwards,
 * a rejected token or a lost WebGL context is reported through onFailure;
 * a single failed tile is not.
 */
export const createMapboxPort: CreateMapPort = async (container, token) => {
  const [{ default: mapboxgl }] = await Promise.all([import('mapbox-gl'), import('mapbox-gl/dist/mapbox-gl.css')])
  const map = new mapboxgl.Map({ ...INTERACTION, container, accessToken: token, style: travelStyle() })
  hideCanvasFromAssistiveTech(map.getCanvas())
  const failures = new Set<(reason: string) => void>()
  let failed: string | null = null
  let loaded = false
  const fail = (reason: string) => {
    if (failed !== null) return
    failed = reason
    ;[...failures].forEach((cb) => cb(reason))
  }

  return new Promise<MapPort>((resolve, reject) => {
    let settled = false
    const abort = (error: Error) => {
      if (settled) return
      settled = true
      map.remove()
      reject(error)
    }
    map.on('error', (event) => {
      const error: unknown = event.error
      if (!isFatalMapError({ loaded, status: errorStatus(error) })) return
      const reason = error instanceof Error && error.message ? error.message : 'map error'
      if (loaded) fail(reason)
      else abort(error instanceof Error ? error : new Error(reason))
    })
    map.on('webglcontextlost', () => {
      if (loaded) fail('webgl context lost')
      else abort(new Error('webgl context lost'))
    })
    map.once('load', () => {
      if (settled) return
      settled = true
      loaded = true
      resolve(wrapMap(map, failures, () => failed))
    })
  })
}
