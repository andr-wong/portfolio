// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import IterationStory from './IterationStory'
import type { IterationStage } from './data'

afterEach(cleanup)

const stages: IterationStage[] = [
  { tag: 'STAGE 1', label: 'First', kind: 'paper', body: 'first body' },
  { tag: 'STAGE 2', label: 'Second', kind: 'spreadsheet', body: 'second body' },
  { tag: 'STAGE 3', label: 'Third', kind: 'pending', body: 'third body' },
]

// { hidden: true } is required here: getByRole excludes aria-hidden subtrees
// by default, but this helper is used precisely to check panels that ARE
// aria-hidden (the inactive stages) as well as the visible one.
function activePanelFor(label: string) {
  return screen.getByRole('heading', { level: 3, name: label, hidden: true }).closest('.iter-panel')
}

describe('IterationStory', () => {
  it('starts on the first stage with the rest hidden', () => {
    render(<IterationStory stages={stages} />)
    expect(activePanelFor('First')).toHaveAttribute('aria-hidden', 'false')
    expect(activePanelFor('Second')).toHaveAttribute('aria-hidden', 'true')
    expect(activePanelFor('Third')).toHaveAttribute('aria-hidden', 'true')
  })

  it('advances on next-arrow click', () => {
    render(<IterationStory stages={stages} />)
    fireEvent.click(screen.getByRole('button', { name: 'Next stage' }))
    expect(activePanelFor('Second')).toHaveAttribute('aria-hidden', 'false')
  })

  it('wraps from the first stage to the last on previous-arrow click', () => {
    render(<IterationStory stages={stages} />)
    fireEvent.click(screen.getByRole('button', { name: 'Previous stage' }))
    expect(activePanelFor('Third')).toHaveAttribute('aria-hidden', 'false')
  })

  it('jumps directly to a stage via its dot', () => {
    render(<IterationStory stages={stages} />)
    fireEvent.click(screen.getByRole('button', { name: 'Go to Third' }))
    expect(activePanelFor('Third')).toHaveAttribute('aria-hidden', 'false')
  })

  it('navigates with the arrow keys', () => {
    render(<IterationStory stages={stages} />)
    fireEvent.keyDown(screen.getByRole('group'), { key: 'ArrowRight' })
    expect(activePanelFor('Second')).toHaveAttribute('aria-hidden', 'false')
    fireEvent.keyDown(screen.getByRole('group'), { key: 'ArrowLeft' })
    expect(activePanelFor('First')).toHaveAttribute('aria-hidden', 'false')
  })

  it('uses the caller-supplied aria-label, not a hardcoded project name', () => {
    render(<IterationStory stages={stages} ariaLabel="How Widget evolved" />)
    expect(screen.getByRole('group', { name: 'How Widget evolved' })).toBeInTheDocument()
  })

  it('renders a real image for a screenshot stage instead of a placeholder', () => {
    render(
      <IterationStory
        stages={[
          {
            tag: 'STAGE 1',
            label: 'Now',
            kind: 'screenshot',
            imageSrc: '/casestudy/example.png',
            imageAlt: 'Example screenshot',
            body: 'body',
          },
        ]}
      />
    )
    expect(screen.getByAltText('Example screenshot')).toBeInTheDocument()
  })
})
