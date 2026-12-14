import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AccessLinksPage } from './AccessLinksPage'

function res(status: number, body?: unknown) {
  return { ok: status < 400, status, headers: new Headers(), json: async () => body, text: async () => JSON.stringify(body) }
}

const item = {
  id: 'id1',
  label: 'Org A',
  createdAt: '2026-12-01T10:00:00Z',
  validUntil: '2026-12-31T10:00:00Z',
  lastUsedAt: null as string | null,
}

function mockBackend(opts: { links?: unknown[]; create?: () => ReturnType<typeof res> } = {}) {
  let links = opts.links ?? [item]
  const mock = vi.fn((url: string, options?: { method?: string; body?: string }) => {
    const method = options?.method ?? 'GET'
    if (url === '/api/admin/access-links' && method === 'GET') return Promise.resolve(res(200, links))
    if (url === '/api/admin/access-links' && method === 'POST') {
      links = [{ ...item, id: 'id2', label: 'Org B' }, ...links]
      return Promise.resolve(opts.create ? opts.create() : res(201, { ...item, id: 'id2', label: 'Org B', code: 'abc123' }))
    }
    if (url === '/api/admin/access-links/id1' && method === 'DELETE') {
      links = []
      return Promise.resolve(res(204))
    }
    return Promise.resolve(res(404, {}))
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

describe('AccessLinksPage', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=tok'
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('lists links with "never" for unused ones and shows the form defaults', async () => {
    mockBackend({ links: [item, { ...item, id: 'id9', label: 'Org C', lastUsedAt: '2026-12-05T08:30:00Z' }] })
    render(<AccessLinksPage />)
    expect(await screen.findByText('Org A')).toBeInTheDocument()
    for (const name of ['Label', 'Valid until', 'Last used']) {
      expect(screen.getByRole('columnheader', { name })).toBeInTheDocument()
    }
    expect(screen.getByText('never')).toBeInTheDocument()
    expect(screen.getByText('05 Dec 2026, 08:30')).toBeInTheDocument()
    expect(screen.getByLabelText('Valid for (days)')).toHaveValue(30)
    expect(screen.getByLabelText('Valid for (days)')).toHaveAttribute('min', '1')
    expect(screen.getByLabelText('Valid for (days)')).toHaveAttribute('max', '90')
    expect(screen.getByText("Organisation or purpose, not a person's name.")).toBeInTheDocument()
  })

  it('creates a link, shows the URL once in a read-only field and reloads the list', async () => {
    const mock = mockBackend()
    render(<AccessLinksPage />)
    await screen.findByText('Org A')
    fireEvent.change(screen.getByLabelText('Label'), { target: { value: 'Org B' } })
    fireEvent.change(screen.getByLabelText('Valid for (days)'), { target: { value: '14' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
    const field = await screen.findByLabelText('Access link')
    expect(field).toHaveValue(`${window.location.origin}/?access=abc123`)
    expect(field).toHaveAttribute('readonly')
    expect(screen.getByText('Shown only once. Copy it now.')).toBeInTheDocument()
    expect(await screen.findByText('Org B')).toBeInTheDocument()
    const post = mock.mock.calls.find(([, o]) => o?.method === 'POST')!
    expect(JSON.parse(post[1]!.body!)).toEqual({ label: 'Org B', validDays: 14 })
  })

  it('copies the link to the clipboard', async () => {
    mockBackend()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<AccessLinksPage />)
    await screen.findByText('Org A')
    fireEvent.change(screen.getByLabelText('Label'), { target: { value: 'Org B' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
    await screen.findByLabelText('Access link')
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/?access=abc123`))
  })

  it('shows the backend error message as alert', async () => {
    mockBackend({ create: () => res(400, { error: 'Label must not be empty' }) })
    render(<AccessLinksPage />)
    await screen.findByText('Org A')
    fireEvent.change(screen.getByLabelText('Label'), { target: { value: ' ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Label must not be empty')
    expect(screen.queryByLabelText('Access link')).not.toBeInTheDocument()
  })

  it('revokes after confirmation and reloads', async () => {
    const mock = mockBackend()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<AccessLinksPage />)
    const row = (await screen.findByText('Org A')).closest('tr')!
    fireEvent.click(within(row).getByRole('button', { name: 'Revoke' }))
    await waitFor(() => expect(screen.queryByText('Org A')).not.toBeInTheDocument())
    expect(mock.mock.calls.some(([u, o]) => u === '/api/admin/access-links/id1' && o?.method === 'DELETE')).toBe(true)
  })

  it('does not revoke when the confirmation is declined', async () => {
    const mock = mockBackend()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<AccessLinksPage />)
    const row = (await screen.findByText('Org A')).closest('tr')!
    fireEvent.click(within(row).getByRole('button', { name: 'Revoke' }))
    expect(mock.mock.calls.some(([, o]) => o?.method === 'DELETE')).toBe(false)
    expect(screen.getByText('Org A')).toBeInTheDocument()
  })
})
