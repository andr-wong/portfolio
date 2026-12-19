// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import type { Camera } from '@/lib/travel/timeline'
import { MapOffError, type MapPort } from './MapPort'
import { createMapboxPort, hideCanvasFromAssistiveTech } from './mapboxPort'

type Listener = (event?: unknown) => void

interface FakeMapInstance {
  readonly options: { container: HTMLElement; center?: unknown; zoom?: number; pitch?: number; bearing?: number }
  removed: boolean
  projected: number
  emit(type: string, event?: unknown): void
}

// A stand-in for the map library: records what it was given and lets a test fire its events.
const lib = vi.hoisted(() => ({ maps: [] as FakeMapInstance[], throwOnCreate: null as Error | null }))

vi.mock('mapbox-gl/dist/mapbox-gl.css', () => ({}))
vi.mock('mapbox-gl', () => {
  class FakeMap {
    readonly listeners = new Map<string, Set<Listener>>()
    readonly canvas = document.createElement('canvas')
    removed = false
    projected = 0
    constructor(readonly options: FakeMapInstance['options']) {
      if (lib.throwOnCreate) throw lib.throwOnCreate
      options.container.append(this.canvas)
      lib.maps.push(this)
    }
    on(type: string, ...rest: unknown[]) {
      const cb = rest[rest.length - 1] as Listener
      this.listeners.set(type, (this.listeners.get(type) ?? new Set()).add(cb))
    }
    once(type: string, cb: Listener) {
      this.on(type, cb)
    }
    off(type: string, ...rest: unknown[]) {
      this.listeners.get(type)?.delete(rest[rest.length - 1] as Listener)
    }
    emit(type: string, event?: unknown) {
      this.listeners.get(type)?.forEach((cb) => cb(event))
    }
    getCanvas() {
      return this.canvas
    }
    remove() {
      this.removed = true
    }
    project() {
      if (this.removed) throw new Error('project on a removed map')
      this.projected += 1
      return { x: 1, y: 2 }
    }
  }
  return { default: { Map: FakeMap } }
})

const CAMERA: Camera = { center: [138.601, -34.928], zoom: 1.6, pitch: 0, bearing: 0 }
const httpError = (status: number, statusText: string) => ({ error: Object.assign(new Error(statusText), { status }) })

let warn: MockInstance<typeof console.warn>
let container: HTMLElement

beforeEach(() => {
  lib.maps = []
  lib.throwOnCreate = null
  container = document.createElement('div')
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => warn.mockRestore())

/** Starts the adapter and waits until it has built its map. */
async function start(signal = new AbortController().signal, camera?: Camera) {
  const before = lib.maps.length
  const pending = createMapboxPort(container, 'pk.x', signal, camera)
  pending.catch(() => {})
  await vi.waitFor(() => expect(lib.maps.length).toBeGreaterThan(before))
  return { pending, map: lib.maps[lib.maps.length - 1] }
}

async function loaded(): Promise<{ port: MapPort; map: FakeMapInstance }> {
  const { pending, map } = await start()
  map.emit('load')
  return { port: await pending, map }
}

describe('createMapboxPort', () => {
  it('builds the map in an element of its own inside the container', async () => {
    const { map } = await loaded()
    expect(map.options.container).not.toBe(container)
    expect(map.options.container.parentElement).toBe(container)
  })

  it('gives two maps in one container two elements, so neither strips the other', async () => {
    await loaded()
    await loaded()
    const [a, b] = lib.maps
    expect(a.options.container).not.toBe(b.options.container)
    expect(container.children).toHaveLength(2)
  })

  it('starts at the camera it is given', async () => {
    const { map } = await start(new AbortController().signal, CAMERA)
    expect(map.options).toMatchObject({ center: [138.601, -34.928], zoom: 1.6, pitch: 0, bearing: 0 })
  })

  it('on destroy removes the map and its element', async () => {
    const { port, map } = await loaded()
    port.destroy()
    expect(map.removed).toBe(true)
    expect(container.children).toHaveLength(0)
  })

  it('on abort while loading removes the map and its element and rejects', async () => {
    const controller = new AbortController()
    const { pending, map } = await start(controller.signal)
    controller.abort()
    await expect(pending).rejects.toBeDefined()
    expect(map.removed).toBe(true)
    expect(container.children).toHaveLength(0)
  })

  it('aborted before the library arrives, builds no map', async () => {
    const controller = new AbortController()
    const pending = createMapboxPort(container, 'pk.x', controller.signal)
    controller.abort()
    await expect(pending).rejects.toBeDefined()
    expect(lib.maps).toHaveLength(0)
    expect(container.children).toHaveLength(0)
  })

  it('names a map that could not be created', async () => {
    lib.throwOnCreate = new Error('Failed to initialize WebGL')
    const pending = createMapboxPort(container, 'pk.x', new AbortController().signal)
    await expect(pending).rejects.toThrow(new MapOffError('creation failed: Failed to initialize WebGL'))
    expect(container.children).toHaveLength(0)
  })

  it.each([
    [httpError(401, 'Unauthorized'), 'error before load: 401 Unauthorized'],
    [httpError(403, 'Forbidden'), 'error before load: 403 Forbidden'],
    [{ error: new Error('layers.x: missing source') }, 'error before load: layers.x: missing source'],
  ])('before load, rejects with the reason on %o', async (event, reason) => {
    const { pending, map } = await start()
    map.emit('error', event)
    await expect(pending).rejects.toThrow(new MapOffError(reason))
    expect(map.removed).toBe(true)
    expect(container.children).toHaveLength(0)
  })

  it('before load, rejects when the WebGL context is lost', async () => {
    const { pending, map } = await start()
    map.emit('webglcontextlost')
    await expect(pending).rejects.toThrow(new MapOffError('WebGL context lost'))
  })

  it('before load, logs a failed glyph or tile request and keeps loading', async () => {
    const { pending, map } = await start()
    map.emit('error', httpError(404, 'Not Found'))
    map.emit('load')
    await expect(pending).resolves.toBeDefined()
    expect(map.removed).toBe(false)
    expect(warn).toHaveBeenCalledWith('[travel] map: 404 Not Found (not fatal)')
  })

  it('before load, logs a tile or glyph request that never got a response and keeps loading', async () => {
    const { pending, map } = await start()
    map.emit('error', { error: new Error('Failed to fetch https://api.mapbox.com/fonts/x?access_token=pk.secret'), tile: {} })
    map.emit('load')
    await expect(pending).resolves.toBeDefined()
    expect(warn).toHaveBeenCalledWith('[travel] map: Failed to fetch https://api.mapbox.com/fonts/x?access_token=[redacted] (not fatal)')
  })

  it('before load, still ends the map on a rejected token from a tile', async () => {
    const { pending, map } = await start()
    map.emit('error', { ...httpError(403, 'Forbidden'), tile: {} })
    await expect(pending).rejects.toThrow(new MapOffError('error before load: 403 Forbidden'))
  })

  it('after load, reports a rejected token as a failure and logs a missing tile', async () => {
    const { port, map } = await loaded()
    const reasons: string[] = []
    port.onFailure((r) => reasons.push(r))
    map.emit('error', httpError(404, 'Not Found'))
    expect(reasons).toEqual([])
    map.emit('error', httpError(401, 'Unauthorized'))
    expect(reasons).toEqual(['error after load: 401 Unauthorized'])
    expect(warn).toHaveBeenCalledWith('[travel] map: 404 Not Found (not fatal)')
  })

  it('after load, reports a lost WebGL context', async () => {
    const { port, map } = await loaded()
    const reasons: string[] = []
    port.onFailure((r) => reasons.push(r))
    map.emit('webglcontextlost')
    expect(reasons).toEqual(['WebGL context lost'])
  })

  it('projects while alive, and after destroy returns the origin without touching the removed map', async () => {
    const { port, map } = await loaded()
    expect(port.project([0, 0])).toEqual({ x: 1, y: 2 })
    port.destroy()
    expect(port.project([0, 0])).toEqual({ x: 0, y: 0 })
    expect(map.projected).toBe(1)
  })
})

describe('hideCanvasFromAssistiveTech', () => {
  it('hides the canvas from assistive technology and takes it out of the tab order', () => {
    const canvas = document.createElement('canvas')
    canvas.setAttribute('tabindex', '0')
    canvas.setAttribute('aria-label', 'Map')
    hideCanvasFromAssistiveTech(canvas)
    expect(canvas.getAttribute('aria-hidden')).toBe('true')
    expect(canvas.tabIndex).toBe(-1)
  })

  it('leaves the rest of the map, including its attribution, alone', () => {
    const container = document.createElement('div')
    const canvas = document.createElement('canvas')
    const attribution = document.createElement('a')
    attribution.href = 'https://www.mapbox.com/about/maps/'
    container.append(canvas, attribution)
    hideCanvasFromAssistiveTech(canvas)
    expect(container.hasAttribute('aria-hidden')).toBe(false)
    expect(attribution.hasAttribute('aria-hidden')).toBe(false)
    expect(attribution.hasAttribute('tabindex')).toBe(false)
  })
})
