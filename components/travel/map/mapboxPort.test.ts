// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { hideCanvasFromAssistiveTech } from './mapboxPort'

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
