// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ClaimForm from './ClaimForm'

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

function fillAndSend() {
  fireEvent.change(screen.getByLabelText('FROM'), { target: { value: 'Sam' } })
  fireEvent.change(screen.getByLabelText('REPLY TO'), { target: { value: 'sam@example.com' } })
  fireEvent.change(screen.getByLabelText(/STILL DOES BY HAND/), { target: { value: 'rostering' } })
  fireEvent.click(screen.getByLabelText('daily'))
  fireEvent.click(screen.getByRole('button', { name: /send to andrew/i }))
}

describe('ClaimForm', () => {
  it('posts the claim to the contact API and confirms', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true })))
    vi.stubGlobal('fetch', fetchMock)
    render(<ClaimForm />)
    fillAndSend()
    await screen.findByRole('status')
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/contact')
    expect(JSON.parse(init.body)).toEqual({ name: 'Sam', email: 'sam@example.com', message: 'Done by hand: rostering\nHow often: daily' })
  })

  it('shows the API error and keeps what was typed', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'Too many requests.' }), { status: 429 })))
    render(<ClaimForm />)
    fillAndSend()
    expect((await screen.findByRole('alert')).textContent).toBe('Too many requests.')
    expect((screen.getByLabelText('FROM') as HTMLInputElement).value).toBe('Sam')
  })

  it('recovers when the network is down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    render(<ClaimForm />)
    fillAndSend()
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/did not send/i))
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(false)
  })
})
