import { describe, expect, it } from 'vitest'
import { metadata } from './page'

describe('travel index metadata', () => {
  it('declares its own canonical, not the homepage', () => {
    expect(metadata.alternates?.canonical).toBe('https://andrwong.com/travel')
  })
})
