// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { createRef, useEffect, type RefObject } from 'react'
import { createFakePort } from './fakePort'
import type { CreateMapPort } from './MapPort'
import { useMapPort } from './useMapPort'
import type { MapSupportEnv } from './support'

// The real adapter, replaced. `adapter.loaded` turns true only if the hook imports the module,
// and stays true for the rest of the file: the no-token test must stay ahead of the loading tests.
const adapter = vi.hoisted(() => ({
  loaded: false,
  create: null as null | ((container: HTMLElement, token: string) => Promise<unknown>),
}))
vi.mock('./mapboxPort', () => {
  adapter.loaded = true
  return {
    createMapboxPort: (container: HTMLElement, token: string) =>
      adapter.create ? adapter.create(container, token) : Promise.reject(new Error('no adapter')),
  }
})

const ON: MapSupportEnv = { token: 'pk.x', reducedMotion: false, webgl: true }

interface Probe {
  status: string
  port: unknown
}

function mount(create: CreateMapPort | undefined, env: () => MapSupportEnv = () => ON) {
  const seen: Probe = { status: '', port: undefined }
  const ref: RefObject<HTMLElement | null> = createRef<HTMLElement>()
  function Host() {
    const result = useMapPort(ref, create, env)
    useEffect(() => {
      seen.status = result.status
      seen.port = result.port
    }, [result])
    return <div ref={ref as RefObject<HTMLDivElement>} />
  }
  const view = render(<Host />)
  return { seen, view }
}

afterEach(cleanup)
beforeEach(() => {
  adapter.create = null
})

describe('useMapPort', () => {
  it('is on once the port is created', async () => {
    const fake = createFakePort()
    const { seen } = mount(async () => fake)
    await waitFor(() => expect(seen.status).toBe('on'))
    expect(seen.port).toBe(fake)
  })

  it('is off when creating the port rejects', async () => {
    const { seen } = mount(async () => {
      throw new Error('boom')
    })
    await waitFor(() => expect(seen.status).toBe('off'))
    expect(seen.port).toBeNull()
  })

  it('goes from on to off when the port reports a failure, and destroys the port', async () => {
    const fake = createFakePort()
    const { seen } = mount(async () => fake)
    await waitFor(() => expect(seen.status).toBe('on'))
    act(() => fake.fail('context lost'))
    await waitFor(() => expect(seen.status).toBe('off'))
    expect(seen.port).toBeNull()
    expect(fake.calls).toContainEqual(['destroy'])
  })

  it('destroys the port on unmount', async () => {
    const fake = createFakePort()
    const { seen, view } = mount(async () => fake)
    await waitFor(() => expect(seen.status).toBe('on'))
    view.unmount()
    expect(fake.calls).toContainEqual(['destroy'])
  })

  it('destroys a port that resolves after unmount', async () => {
    const fake = createFakePort()
    let resolve!: (p: typeof fake) => void
    const { view } = mount(() => new Promise((r) => (resolve = r)))
    view.unmount()
    resolve(fake)
    await waitFor(() => expect(fake.calls).toContainEqual(['destroy']))
  })

  it('without a create function, is off with no token and never loads the adapter', async () => {
    const { seen } = mount(undefined, () => ({ ...ON, token: undefined }))
    await waitFor(() => expect(seen.status).toBe('off'))
    expect(adapter.loaded).toBe(false)
  })

  it('without a create function, loads the adapter once the map is on', async () => {
    const fake = createFakePort()
    const args: unknown[] = []
    adapter.create = async (container, token) => {
      args.push(container, token)
      return fake
    }
    const { seen } = mount(undefined)
    await waitFor(() => expect(seen.status).toBe('on'))
    expect(adapter.loaded).toBe(true)
    expect(seen.port).toBe(fake)
    expect(args[0]).toBeInstanceOf(HTMLElement)
    expect(args[1]).toBe('pk.x')
  })

  it('without a create function, is off when the adapter rejects', async () => {
    const { seen } = mount(undefined)
    await waitFor(() => expect(seen.status).toBe('off'))
  })

  it.each([
    ['no token', { ...ON, token: undefined }],
    ['reduced motion', { ...ON, reducedMotion: true }],
    ['no WebGL', { ...ON, webgl: false }],
  ])('is off and never creates a port with %s', async (_name, env) => {
    let created = false
    const { seen } = mount(async () => {
      created = true
      return createFakePort()
    }, () => env)
    await waitFor(() => expect(seen.status).toBe('off'))
    expect(created).toBe(false)
  })

  it('is off when reading the environment throws', async () => {
    const { seen } = mount(async () => createFakePort(), () => {
      throw new Error('no matchMedia')
    })
    await waitFor(() => expect(seen.status).toBe('off'))
  })

  it('is off when create throws synchronously', async () => {
    const { seen } = mount(() => {
      throw new Error('sync')
    })
    await waitFor(() => expect(seen.status).toBe('off'))
  })
})
