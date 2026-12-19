// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { createRef, useEffect, type RefObject } from 'react'
import { createFakePort } from './fakePort'
import type { CreateMapPort } from './MapPort'
import { useMapPort } from './useMapPort'
import type { MapSupportEnv } from './support'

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

  it('is off without a create function', async () => {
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
