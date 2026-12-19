'use client'

import { useEffect, useState, type RefObject } from 'react'
import type { CreateMapPort, MapPort } from './MapPort'
import { decideMapSupport, type MapSupportEnv } from './support'

export type MapStatus = 'pending' | 'on' | 'off'

interface MapPortState {
  readonly status: MapStatus
  readonly port: MapPort | null
}

const PENDING: MapPortState = { status: 'pending', port: null }
const OFF: MapPortState = { status: 'off', port: null }

function hasWebgl(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

/** The real adapter, fetched only once the map has been decided on. */
const loadMapboxPort: CreateMapPort = async (container, token) => {
  const { createMapboxPort } = await import('./mapboxPort')
  return createMapboxPort(container, token)
}

export function readMapEnv(): MapSupportEnv {
  return {
    token: process.env.NEXT_PUBLIC_MAPBOX_TOKEN,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    webgl: hasWebgl(),
  }
}

/**
 * 'pending' until decided; 'off' forever after any failure. Never throws:
 * every failure path ends in 'off' and the page stays the plain document.
 * Without `create`, the real adapter is loaded on demand, in the browser,
 * only when the map is on. `readEnv` exists so tests can supply what jsdom lacks.
 */
export function useMapPort(
  container: RefObject<HTMLElement | null>,
  create?: CreateMapPort,
  readEnv: () => MapSupportEnv = readMapEnv,
): MapPortState {
  const [state, setState] = useState<MapPortState>(PENDING)

  useEffect(() => {
    let cancelled = false
    let port: MapPort | null = null
    let unsubscribe: (() => void) | null = null

    const teardown = () => {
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
    const fail = () => {
      teardown()
      if (!cancelled) setState(OFF)
    }

    const start = () => {
      const element = container.current
      let token: string | undefined
      try {
        const env = readEnv()
        token = decideMapSupport(env) === 'on' ? env.token : undefined
      } catch {
        token = undefined
      }
      if (!token || !element) return fail()

      let pending: Promise<MapPort>
      try {
        pending = (create ?? loadMapboxPort)(element, token)
      } catch {
        return fail()
      }
      pending.then(
        (created) => {
          port = created
          if (cancelled) return teardown()
          try {
            unsubscribe = created.onFailure(fail)
          } catch {
            return fail()
          }
          setState({ status: 'on', port: created })
        },
        () => fail(),
      )
    }

    start()
    return () => {
      cancelled = true
      teardown()
    }
    // `container`, `create` and `readEnv` are expected to be stable for the page's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return state
}
