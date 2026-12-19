import { describe, expect, it } from 'vitest'
import { pointerOffset, springStep } from './tilt'

describe('pointerOffset', () => {
  const rect = { left: 100, top: 200, width: 400, height: 200 }
  it('is zero at the centre and one at the edges', () => {
    expect(pointerOffset(rect, 300, 300)).toEqual({ x: 0, y: 0 })
    expect(pointerOffset(rect, 500, 200)).toEqual({ x: 1, y: -1 })
  })
  it('never goes past the edges', () => {
    expect(pointerOffset(rect, 9000, -9000)).toEqual({ x: 1, y: -1 })
  })
  it('is zero for a card with no size', () => {
    expect(pointerOffset({ left: 0, top: 0, width: 0, height: 0 }, 5, 5)).toEqual({ x: 0, y: 0 })
  })
})

describe('springStep', () => {
  it('moves toward the target and settles on it', () => {
    let s = { value: 0, velocity: 0 }
    const first = springStep(s, 1, 1 / 60)
    expect(first.value).toBeGreaterThan(0)
    expect(first.value).toBeLessThan(1)
    for (let i = 0; i < 600; i++) s = springStep(s, 1, 1 / 60)
    expect(s.value).toBeCloseTo(1, 3)
    expect(s.velocity).toBeCloseTo(0, 3)
  })
  it('returns a new state and leaves the old one alone', () => {
    const s = Object.freeze({ value: 0, velocity: 0 })
    expect(springStep(s, 1, 1 / 60)).not.toBe(s)
  })
  it('stays stable after a long pause between frames', () => {
    const s = springStep({ value: 0, velocity: 0 }, 1, 5)
    expect(Math.abs(s.value)).toBeLessThan(3)
  })
})
