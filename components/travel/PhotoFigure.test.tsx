// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { getTravelData } from '@/lib/travel/load'
import PhotoFigure from './PhotoFigure'

const photo = getTravelData().photos[0]

afterEach(cleanup)

describe('PhotoFigure sizes', () => {
  it('defaults to the story-column hint', () => {
    render(<PhotoFigure photo={photo} />)
    expect(screen.getByRole('img')).toHaveAttribute('sizes', '(min-width: 900px) 760px, 100vw')
  })

  it('honours the sizes prop', () => {
    render(<PhotoFigure photo={photo} sizes="100vw" />)
    expect(screen.getByRole('img')).toHaveAttribute('sizes', '100vw')
  })
})
