import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createAccessLink, listAccessLinks, revokeAccessLink } from './accessLinkApi'

function okResponse(body: unknown = {}, status = 200) {
  return { ok: true, status, headers: new Headers(), json: async () => body, text: async () => JSON.stringify(body) }
}

describe('accessLinkApi', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=tok123'
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okResponse()))
  })

  function lastCall() {
    const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls
    const [path, options] = calls[calls.length - 1]
    return { path, options }
  }

  it('listAccessLinks GETs /api/admin/access-links', async () => {
    ;(fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(okResponse([{ id: 'a1', label: 'Org A' }]))
    const result = await listAccessLinks()
    expect(result).toHaveLength(1)
    const { path, options } = lastCall()
    expect(path).toBe('/api/admin/access-links')
    expect(options.method).toBe('GET')
  })

  it('createAccessLink POSTs label and validDays', async () => {
    ;(fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(okResponse({ id: 'a1', code: 'c0de' }, 201))
    const result = await createAccessLink('Org A', 14)
    expect(result.code).toBe('c0de')
    const { path, options } = lastCall()
    expect(path).toBe('/api/admin/access-links')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({ label: 'Org A', validDays: 14 })
  })

  it('revokeAccessLink DELETEs the encoded id', async () => {
    ;(fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({ ...okResponse(), status: 204 })
    await revokeAccessLink('a/1')
    const { path, options } = lastCall()
    expect(path).toBe('/api/admin/access-links/a%2F1')
    expect(options.method).toBe('DELETE')
  })
})
