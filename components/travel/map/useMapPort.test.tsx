// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { createRef, StrictMode, useEffect, type RefObject } from 'react'
import type { Camera } from '@/lib/travel/timeline'
import { createFakePort, deferredCreate } from './fakePort'
import { MapOffError, type CreateMapPort } from './MapPort'
import { adapterLoader, MAP_LOAD_TIMEOUT_MS, useMapPort } from './useMapPort'
import type { MapSupportEnv } from './support'

// The real adapter, replaced. `adapter.loaded` turns true only if the hook imports the module,
// and stays true for the rest of the file: the no-token test must stay ahead of the loading tests.
const adapter = vi.hoisted(() => ({
  loaded: false,
  create: null as null | ((container: HTMLElement, token: string, signal: AbortSignal) => Promise<unknown>),
}))
vi.mock('./mapboxPort', () => {
  adapter.loaded = true
  return {
    createMapboxPort: (container: HTMLElement, token: string, signal: AbortSignal) =>
      adapter.create ? adapter.create(container, token, signal) : Promise.reject(new Error('no adapter')),
  }
})

const ON: MapSupportEnv = { token: 'pk.x', reducedMotion: false, webgl: true }
const CAMERA: Camera = { center: [138.601, -34.928], zoom: 1.6, pitch: 0, bearing: 0 }

interface Probe {
  status: string
  port: unknown
}

function mount(create: CreateMapPort | undefined, env: () => MapSupportEnv = () => ON, strict = false) {
  const seen: Probe = { status: '', port: undefined }
  const ref: RefObject<HTMLElement | null> = createRef<HTMLElement>()
  function Host() {
    const result = useMapPort(ref, create, env, CAMERA)
    useEffect(() => {
      seen.status = result.status
      seen.port = result.port
    }, [result])
    return <div ref={ref as RefObject<HTMLDivElement>} />
  }
  const view = render(strict ? <StrictMode><Host /></StrictMode> : <Host />)
  return { seen, view }
}

let warn: MockInstance<typeof console.warn>
const offLines = () => warn.mock.calls.map((c) => String(c[0])).filter((line) => line.startsWith('[travel] map off:'))

afterEach(() => {
  cleanup()
  warn.mockRestore()
  vi.useRealTimers()
})
beforeEach(() => {
  adapter.create = null
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('useMapPort', () => {
  it('is on once the port is created, and logs nothing', async () => {
    const fake = createFakePort()
    const { seen } = mount(async () => fake)
    await waitFor(() => expect(seen.status).toBe('on'))
    expect(seen.port).toBe(fake)
    expect(warn).not.toHaveBeenCalled()
  })

  it('gives the adapter the container, the token, an abort signal and the first camera', async () => {
    const created = deferredCreate()
    mount(created.create)
    expect(created.calls).toHaveLength(1)
    const [call] = created.calls
    expect(call.container).toBeInstanceOf(HTMLElement)
    expect(call.token).toBe('pk.x')
    expect(call.signal.aborted).toBe(false)
    expect(call.camera).toEqual(CAMERA)
  })

  it('is off when creating the port rejects, and says why', async () => {
    const { seen } = mount(async () => {
      throw new Error('boom')
    })
    await waitFor(() => expect(seen.status).toBe('off'))
    expect(seen.port).toBeNull()
    expect(offLines()).toEqual(['[travel] map off: creation failed: boom'])
  })

  it("logs the adapter's own reason as it is", async () => {
    const { seen } = mount(async () => {
      throw new MapOffError('error before load: 403 Forbidden')
    })
    await waitFor(() => expect(seen.status).toBe('off'))
    expect(offLines()).toEqual(['[travel] map off: error before load: 403 Forbidden'])
  })

  it('goes from on to off when the port reports a failure, destroys the port, and says why', async () => {
    const fake = createFakePort()
    const { seen } = mount(async () => fake)
    await waitFor(() => expect(seen.status).toBe('on'))
    act(() => fake.fail('WebGL context lost'))
    await waitFor(() => expect(seen.status).toBe('off'))
    expect(seen.port).toBeNull()
    expect(fake.calls).toContainEqual(['destroy'])
    expect(offLines()).toEqual(['[travel] map off: WebGL context lost'])
  })

  it('destroys the port on unmount', async () => {
    const fake = createFakePort()
    const { seen, view } = mount(async () => fake)
    await waitFor(() => expect(seen.status).toBe('on'))
    view.unmount()
    expect(fake.calls).toContainEqual(['destroy'])
  })

  it('aborts a creation still in progress on unmount, sets no state and logs nothing', async () => {
    const created = deferredCreate()
    const { seen, view } = mount(created.create)
    view.unmount()
    expect(created.calls[0].signal.aborted).toBe(true)
    await act(async () => {})
    expect(seen.status).toBe('pending')
    expect(warn).not.toHaveBeenCalled()
  })

  it('destroys a port that resolves after unmount', async () => {
    const fake = createFakePort()
    let resolve!: (p: typeof fake) => void
    const { view } = mount(() => new Promise((r) => (resolve = r)))
    view.unmount()
    resolve(fake)
    await waitFor(() => expect(fake.calls).toContainEqual(['destroy']))
  })

  it('in StrictMode, aborts the first creation and is on with the second', async () => {
    const created = deferredCreate()
    const { seen } = mount(created.create, () => ON, true)
    expect(created.calls).toHaveLength(2)
    expect(created.calls[0].signal.aborted).toBe(true)
    expect(created.calls[1].signal.aborted).toBe(false)
    const second = createFakePort()
    await act(async () => created.resolve(1, second))
    expect(seen.status).toBe('on')
    expect(seen.port).toBe(second)
    expect(warn).not.toHaveBeenCalled()
  })

  it(`is off after ${MAP_LOAD_TIMEOUT_MS / 1000} s without a map, and aborts the creation`, async () => {
    vi.useFakeTimers()
    const created = deferredCreate()
    const { seen } = mount(created.create)
    await act(async () => vi.advanceTimersByTime(MAP_LOAD_TIMEOUT_MS - 1))
    expect(seen.status).toBe('pending')
    await act(async () => vi.advanceTimersByTime(1))
    expect(seen.status).toBe('off')
    expect(created.calls[0].signal.aborted).toBe(true)
    expect(offLines()).toEqual([`[travel] map off: load timed out after ${MAP_LOAD_TIMEOUT_MS / 1000} s`])
  })

  it('does not time out once the map is on', async () => {
    vi.useFakeTimers()
    const fake = createFakePort()
    const { seen } = mount(async () => fake)
    await act(async () => {})
    expect(seen.status).toBe('on')
    await act(async () => vi.advanceTimersByTime(MAP_LOAD_TIMEOUT_MS * 2))
    expect(seen.status).toBe('on')
    expect(warn).not.toHaveBeenCalled()
  })

  it('without a create function, is off with no token and never loads the adapter', async () => {
    const { seen } = mount(undefined, () => ({ ...ON, token: undefined }))
    await waitFor(() => expect(seen.status).toBe('off'))
    expect(adapter.loaded).toBe(false)
    expect(offLines()).toEqual(['[travel] map off: no token (NEXT_PUBLIC_MAPBOX_TOKEN is not set)'])
  })

  it('without a create function, loads the adapter once the map is on', async () => {
    const fake = createFakePort()
    const args: unknown[] = []
    adapter.create = async (container, token, signal) => {
      args.push(container, token, signal)
      return fake
    }
    const { seen } = mount(undefined)
    await waitFor(() => expect(seen.status).toBe('on'))
    expect(adapter.loaded).toBe(true)
    expect(seen.port).toBe(fake)
    expect(args[0]).toBeInstanceOf(HTMLElement)
    expect(args[1]).toBe('pk.x')
    expect(args[2]).toBeInstanceOf(AbortSignal)
  })

  it('without a create function, is off when the adapter rejects', async () => {
    const { seen } = mount(undefined)
    await waitFor(() => expect(seen.status).toBe('off'))
    expect(offLines()).toEqual(['[travel] map off: creation failed: no adapter'])
  })

  it.each([
    ['no token', { ...ON, token: undefined }, 'no token (NEXT_PUBLIC_MAPBOX_TOKEN is not set)'],
    ['reduced motion', { ...ON, reducedMotion: true }, 'reduced motion is on'],
    ['no WebGL', { ...ON, webgl: false }, 'no WebGL'],
  ])('is off, says why and never creates a port with %s', async (_name, env, reason) => {
    let created = false
    const { seen } = mount(async () => {
      created = true
      return createFakePort()
    }, () => env)
    await waitFor(() => expect(seen.status).toBe('off'))
    expect(created).toBe(false)
    expect(offLines()).toEqual([`[travel] map off: ${reason}`])
  })

  it('is off when reading the environment throws', async () => {
    const { seen } = mount(async () => createFakePort(), () => {
      throw new Error('no matchMedia')
    })
    await waitFor(() => expect(seen.status).toBe('off'))
    expect(offLines()).toEqual(['[travel] map off: could not read the environment: no matchMedia'])
  })

  it('is off when create throws synchronously', async () => {
    const { seen } = mount(() => {
      throw new Error('sync')
    })
    await waitFor(() => expect(seen.status).toBe('off'))
    expect(offLines()).toEqual(['[travel] map off: creation failed: sync'])
  })
})

describe('adapterLoader', () => {
  it('names a failed adapter download as such', async () => {
    const load = adapterLoader(() => Promise.reject(new Error('Loading chunk 7 failed')))
    await expect(load(document.createElement('div'), 'pk.x', new AbortController().signal)).rejects.toThrow(
      new MapOffError('adapter failed to load: Loading chunk 7 failed'),
    )
  })

  it('passes every argument through to the adapter', async () => {
    const fake = createFakePort()
    const createMapboxPort = vi.fn<CreateMapPort>(async () => fake)
    const load = adapterLoader(async () => ({ createMapboxPort }))
    const container = document.createElement('div')
    const signal = new AbortController().signal
    await expect(load(container, 'pk.x', signal, CAMERA)).resolves.toBe(fake)
    expect(createMapboxPort).toHaveBeenCalledWith(container, 'pk.x', signal, CAMERA)
  })
})
