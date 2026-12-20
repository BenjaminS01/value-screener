import { StrictMode } from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { apiFetch } from './api/apiClient'

vi.mock('./pages/PortfolioPage', async () => {
  const React = await import('react')
  return {
    PortfolioPage: () => {
      React.useEffect(() => {
        apiFetch('/api/some-page-call').catch(() => {})
      }, [])
      return <h1>Portfolio-Seite</h1>
    },
  }
})
vi.mock('./pages/ResearchOverviewPage', () => ({
  ResearchOverviewPage: () => <h1>Research-Seite</h1>,
}))

vi.mock('./pages/AccessLinksPage', () => ({
  AccessLinksPage: () => <h1>Access-links-Seite</h1>,
}))

const USER = { username: 'ben', role: 'ADMIN' }

function res(status: number, body?: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    json: async () => body, text: async () => JSON.stringify(body),
  }
}

function stubFetch(routes: Record<string, () => unknown>) {
  const fn = vi.fn(async (path: string, init?: { method?: string }) => {
    const key = `${init?.method ?? 'GET'} ${path}`
    const handler = routes[key]
    if (!handler) throw new Error(`unexpected fetch ${key}`)
    return handler()
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

describe('App', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=tok'
  })

  it('shows the login page when /api/auth/me returns 401', async () => {
    stubFetch({ 'GET /api/auth/me': () => res(401, { error: 'Authentication required' }) })
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Portfolio' })).not.toBeInTheDocument()
  })

  it('shows header and start page when logged in', async () => {
    stubFetch({ 'GET /api/auth/me': () => res(200, USER) })
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Value Screener' })).toBeInTheDocument()
    expect(screen.getByText('ben (ADMIN)')).toBeInTheDocument()
    expect(within(screen.getByRole('banner')).getByRole('button', { name: 'Portfolio' })).toBeInTheDocument()
    expect(within(screen.getByRole('banner')).getByRole('button', { name: 'Research' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
  })

  it('shows the "Access links" nav button for ADMIN and opens the page', async () => {
    stubFetch({ 'GET /api/auth/me': () => res(200, USER) })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Access links' }))
    expect(await screen.findByRole('heading', { name: 'Access-links-Seite' })).toBeInTheDocument()
  })

  it('hides the "Access links" nav button for USER and guest', async () => {
    stubFetch({ 'GET /api/auth/me': () => res(200, { username: 'u', role: 'USER', guest: false }) })
    const { unmount } = render(<App />)
    await within(await screen.findByRole('banner')).findByRole('button', { name: 'Portfolio' })
    expect(screen.queryByRole('button', { name: 'Access links' })).not.toBeInTheDocument()
    unmount()
    stubFetch({ 'GET /api/auth/me': () => res(200, { username: 'Guest', role: 'USER', guest: true }) })
    render(<App />)
    await within(await screen.findByRole('banner')).findByRole('button', { name: 'Portfolio' })
    expect(screen.queryByRole('button', { name: 'Access links' })).not.toBeInTheDocument()
  })

  it('logout returns to the login page', async () => {
    const fetchMock = stubFetch({
      'GET /api/auth/me': () => res(200, USER),
      'POST /api/auth/logout': () => res(204),
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Log out' }))
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(screen.queryByText('Session expired, please log in again')).not.toBeInTheDocument()
  })

  it('logout after the session expired ends cleanly on the login page', async () => {
    const fetchMock = stubFetch({
      'GET /api/auth/me': () => res(200, USER),
      'POST /api/auth/logout': () => res(401, { error: 'Authentication required' }),
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Log out' }))
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(fetchMock.mock.calls.filter(([p]) => p === '/api/auth/me')).toHaveLength(1)
    expect(screen.queryByText('Session expired, please log in again')).not.toBeInTheDocument()
  })

  it('Impressum and Datenschutz are reachable without login', async () => {
    stubFetch({ 'GET /api/auth/me': () => res(401, { error: 'Authentication required' }) })
    render(<App />)
    await screen.findByRole('heading', { name: 'Log in' })
    fireEvent.click(screen.getAllByRole('button', { name: 'Legal notice (Impressum)' })[0])
    expect(screen.getByRole('heading', { name: 'Impressum' })).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Privacy (Datenschutz)' })[0])
    expect(screen.getByRole('heading', { name: 'Datenschutzerklärung' })).toBeInTheDocument()
  })

  it('a 401 from any later call returns to login with the session note', async () => {
    const fetchMock = stubFetch({
      'GET /api/auth/me': () => res(200, USER),
      'GET /api/some-page-call': () => res(401, { error: 'Authentication required' }),
    })
    render(<App />)
    fireEvent.click(await within(await screen.findByRole('banner')).findByRole('button', { name: 'Portfolio' }))
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(screen.getByText('Session expired, please log in again')).toBeInTheDocument()
    await waitFor(() => {
      expect(fetchMock.mock.calls.filter(([p]) => p === '/api/auth/me')).toHaveLength(1)
    })
  })

  describe('access link', () => {
    const GUEST = { username: 'Guest', role: 'USER', guest: true }
    afterEach(() => {
      window.history.replaceState(null, '', '/')
      vi.restoreAllMocks()
    })

    it('redeems ?access= code, removes it from the URL first, shows "Guest"', async () => {
      window.history.replaceState(null, '', '/?access=abc&x=1#h')
      const order: string[] = []
      const replaceSpy = vi.spyOn(window.history, 'replaceState').mockImplementation((_s, _t, url) => {
        order.push(`replace ${String(url)}`)
      })
      const fetchMock = stubFetch({
        'POST /api/auth/access-link': () => {
          order.push('redeem')
          return res(200, GUEST)
        },
      })
      render(<App />)
      expect(await screen.findByText('Guest')).toBeInTheDocument()
      expect(screen.queryByText(/\(USER\)/)).not.toBeInTheDocument()
      expect(replaceSpy).toHaveBeenCalledWith(null, '', '/?x=1#h')
      expect(order).toEqual(['replace /?x=1#h', 'redeem'])
      const [, init] = fetchMock.mock.calls[0] as unknown as [string, { body: string }]
      expect(init.body).toBe('{"code":"abc"}')
    })

    it('invalid code shows login with the invalid-link note', async () => {
      window.history.replaceState(null, '', '/?access=bad')
      stubFetch({
        'POST /api/auth/access-link': () => res(401, { error: 'Invalid access link' }),
        'GET /api/auth/me': () => res(401, { error: 'Authentication required' }),
      })
      render(<App />)
      expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
      expect(screen.getByText('This access link is no longer valid.')).toBeInTheDocument()
    })

    it('a redeem failing with 500 shows the generic note', async () => {
      window.history.replaceState(null, '', '/?access=abc')
      stubFetch({
        'POST /api/auth/access-link': () => res(500, { error: 'boom' }),
        'GET /api/auth/me': () => res(401, { error: 'Authentication required' }),
      })
      render(<App />)
      expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
      expect(screen.getByText('Could not open the access link. Please open the link again.')).toBeInTheDocument()
    })

    it('a 401 on a later call as guest shows the open-your-link note', async () => {
      stubFetch({
        'GET /api/auth/me': () => res(200, GUEST),
        'GET /api/some-page-call': () => res(401, { error: 'Authentication required' }),
      })
      render(<App />)
      fireEvent.click(await within(await screen.findByRole('banner')).findByRole('button', { name: 'Portfolio' }))
      expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
      expect(
        screen.getByText('Session expired, please open your access link again.'),
      ).toBeInTheDocument()
    })

    it('429 on redeem shows the too-many-attempts text', async () => {
      window.history.replaceState(null, '', '/?access=abc')
      stubFetch({
        'POST /api/auth/access-link': () => ({
          ...res(429, { error: 'Too many' }),
          headers: new Headers({ 'Retry-After': '120' }),
        }),
        'GET /api/auth/me': () => res(401, { error: 'Authentication required' }),
      })
      render(<App />)
      expect(
        await screen.findByText('Too many login attempts, please try again in 2 minutes'),
      ).toBeInTheDocument()
    })

    it('admin opening a link stays admin', async () => {
      window.history.replaceState(null, '', '/?access=abc')
      stubFetch({
        'POST /api/auth/access-link': () => res(200, { username: 'admin', role: 'ADMIN', guest: false }),
      })
      render(<App />)
      expect(await screen.findByText('admin (ADMIN)')).toBeInTheDocument()
    })

    it('StrictMode: redeems exactly once and shows Guest', async () => {
      window.history.replaceState(null, '', '/?access=abc')
      const fetchMock = stubFetch({ 'POST /api/auth/access-link': () => res(200, GUEST) })
      render(
        <StrictMode>
          <App />
        </StrictMode>,
      )
      expect(await screen.findByText('Guest')).toBeInTheDocument()
      expect(fetchMock.mock.calls.map((c) => `${(c[1] as { method?: string })?.method ?? 'GET'} ${c[0]}`)).toEqual([
        'POST /api/auth/access-link',
      ])
    })

    it('StrictMode: invalid code still shows the note', async () => {
      window.history.replaceState(null, '', '/?access=bad')
      const fetchMock = stubFetch({
        'POST /api/auth/access-link': () => res(401, { error: 'Invalid access link' }),
        'GET /api/auth/me': () => res(401, { error: 'Authentication required' }),
      })
      render(
        <StrictMode>
          <App />
        </StrictMode>,
      )
      expect(await screen.findByText('This access link is no longer valid.')).toBeInTheDocument()
      expect(fetchMock.mock.calls.filter((c) => c[0] === '/api/auth/access-link')).toHaveLength(1)
    })

    it('no access param: no redeem call', async () => {
      const fetchMock = stubFetch({ 'GET /api/auth/me': () => res(200, USER) })
      render(<App />)
      await screen.findByText('ben (ADMIN)')
      expect(fetchMock.mock.calls.map((c) => c[0])).toEqual(['/api/auth/me'])
    })
  })
})
