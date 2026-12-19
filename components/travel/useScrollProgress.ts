'use client'

import { useEffect, useState, type RefObject } from 'react'

export const clamp01 = (n: number): number => Math.min(1, Math.max(0, n))

/** 0..1 share of the element scrolled past, updated at most once per animation frame. */
export function scrollProgress(rect: { top: number; height: number }, viewportHeight: number): number {
  const travel = rect.height - viewportHeight
  if (travel <= 0) return 0
  return clamp01(-rect.top / travel)
}

const defaultViewportHeight = () => window.innerHeight

/**
 * Calls `onProgress` with the element's scroll progress now, then at most once per
 * animation frame after any scroll, resize or orientation change. Returns an unsubscribe.
 * `viewportHeight` is the height the element's sticky content occupies.
 */
export function subscribeScrollProgress(
  element: HTMLElement,
  onProgress: (progress: number) => void,
  viewportHeight: () => number = defaultViewportHeight,
): () => void {
  let frame: number | null = null
  const read = () => {
    frame = null
    onProgress(scrollProgress(element.getBoundingClientRect(), viewportHeight()))
  }
  const schedule = () => {
    if (frame === null) frame = requestAnimationFrame(read)
  }
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  window.addEventListener('orientationchange', schedule)
  read()
  return () => {
    if (frame !== null) cancelAnimationFrame(frame)
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    window.removeEventListener('orientationchange', schedule)
  }
}

/** Scroll progress as React state. For per-frame work, prefer subscribeScrollProgress, which skips rendering. */
export function useScrollProgress(ref: RefObject<HTMLElement | null>): number {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    return subscribeScrollProgress(element, setProgress)
  }, [ref])
  return progress
}
