import { FormEvent, useCallback, useEffect, useState } from 'react'
import {
  AccessLinkItem,
  createAccessLink,
  listAccessLinks,
  revokeAccessLink,
} from '../api/accessLinkApi'
import { writeErrorText } from '../api/errorText'
import { formatDate, formatDateTime } from '../research/format'

export function AccessLinksPage() {
  const [links, setLinks] = useState<AccessLinkItem[]>([])
  const [label, setLabel] = useState('')
  const [validDays, setValidDays] = useState('30')
  const [createdUrl, setCreatedUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    listAccessLinks()
      .then((rows) => setLinks(rows))
      .catch((err: unknown) => setError(writeErrorText(err)))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const created = await createAccessLink(label, Number(validDays))
      setCreatedUrl(`${window.location.origin}/?access=${created.code}`)
      setLabel('')
      load()
    } catch (err) {
      setCreatedUrl(null)
      setError(writeErrorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleRevoke(link: AccessLinkItem) {
    if (!window.confirm(`Revoke access link "${link.label}"?`)) return
    setError(null)
    try {
      await revokeAccessLink(link.id)
    } catch (err) {
      setError(writeErrorText(err))
    }
    load()
  }

  async function handleCopy() {
    if (createdUrl === null) return
    try {
      await navigator.clipboard.writeText(createdUrl)
    } catch {
      setError('Could not copy, please select the link and copy it manually')
    }
  }

  return (
    <section>
      <h1>Access links</h1>
      {error && <p role="alert">{error}</p>}
      <div className="card">
        <h2>Create link</h2>
        <form onSubmit={handleCreate}>
          <div>
            <label htmlFor="access-link-label">Label</label>
            <input
              id="access-link-label"
              type="text"
              value={label}
              maxLength={60}
              required
              onChange={(e) => setLabel(e.target.value)}
            />
            <p className="muted">Organisation or purpose, not a person&apos;s name.</p>
          </div>
          <div>
            <label htmlFor="access-link-days">Valid for (days)</label>
            <input
              id="access-link-days"
              type="number"
              min={1}
              max={90}
              value={validDays}
              required
              onChange={(e) => setValidDays(e.target.value)}
            />
          </div>
          <button type="submit" disabled={busy}>
            Create
          </button>
        </form>
        {createdUrl !== null && (
          <div>
            <label htmlFor="access-link-url">Access link</label>
            <input id="access-link-url" type="text" readOnly value={createdUrl} />
            <button type="button" onClick={handleCopy}>
              Copy
            </button>
            <p className="notice">Shown only once. Copy it now.</p>
          </div>
        )}
      </div>
      <div className="card">
        <h2>Existing links</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Label</th>
                <th>Valid until</th>
                <th>Last used</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {links.map((link) => (
                <tr key={link.id}>
                  <td>{link.label}</td>
                  <td>{formatDate(link.validUntil)}</td>
                  <td>{link.lastUsedAt === null ? 'never' : formatDateTime(link.lastUsedAt)}</td>
                  <td>
                    <button type="button" onClick={() => handleRevoke(link)}>
                      Revoke
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
