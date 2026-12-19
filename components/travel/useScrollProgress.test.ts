// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { scrollProgress, useScrollProgress } from './useScrollProgress'

afterEach(cleanup)

describe('scrollProgress', () => {
  it('is 0 before the element reaches the top', () => {
    expect(scrollProgress({ top: 200, height: 5000 }, 800)).toBe(0)
  })
  it('is 1 when the last viewport of the element is showing', () => {
    expect(scrollProgress({ top: -4200, height: 5000 }, 800)).toBe(1)
  })
  it('is 0.5 halfway', () => {
    expect(scrollProgress({ top: -2100, height: 5000 }, 800)).toBe(0.5)
  })
  it('is 0 for an element no taller than the viewport', () => {
    expect(scrollProgress({ top: 0, height: 800 }, 800)).toBe(0)
  })
  it('stays at 1 once the element has scrolled past', () => {
    expect(scrollProgress({ top: -9000, height: 5000 }, 800)).toBe(1)
  })
})

describe('useScrollProgress', () => {
  it('follows scroll, reading the element at most once per animation frame', async () => {
    const element = document.createElement('div')
    let top = 0
    const rect = vi.fn(() => ({ top, height: 5000 }) as DOMRect)
    element.getBoundingClientRect = rect
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 })
    const ref = { current: element }
    const { result } = renderHook(() => useScrollProgress(ref))
    expect(result.current).toBe(0)
    const reads = rect.mock.calls.length

    top = -2100
    await act(async () => {
      window.dispatchEvent(new Event('scroll'))
      window.dispatchEvent(new Event('scroll'))
      window.dispatchEvent(new Event('scroll'))
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
    })
    expect(result.current).toBe(0.5)
    expect(rect.mock.calls.length).toBe(reads + 1)
  })
})
