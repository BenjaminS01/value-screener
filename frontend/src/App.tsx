import { useEffect, useRef, useState } from 'react'
import { ApiError, setUnauthorizedHandler } from './api/apiClient'
import { AuthUser, fetchCurrentUser, logout, redeemAccessLink } from './api/authApi'
import { Footer } from './components/Footer'
import { View } from './navigation'
import { DatenschutzPage } from './pages/DatenschutzPage'
import { ImpressumPage } from './pages/ImpressumPage'
import { LoginPage, loginErrorMessage } from './pages/LoginPage'
import { AccessLinksPage } from './pages/AccessLinksPage'
import { PortfolioPage } from './pages/PortfolioPage'
import { ResearchDetailPage } from './pages/ResearchDetailPage'
import { ResearchOverviewPage } from './pages/ResearchOverviewPage'
import { StartPage } from './pages/StartPage'

const SESSION_EXPIRED_NOTE = 'Session expired, please log in again'
const GUEST_SESSION_EXPIRED_NOTE = 'Session expired, please open your access link again.'
const LINK_FAILED_NOTE = 'Could not open the access link. Please open the link again.'
const INVALID_LINK_NOTE = 'This access link is no longer valid.'

// Takes the access code out of the address bar (before any request, so a reload or a second
// effect run cannot redeem it again) and returns it.
function takeAccessCode(): string | null {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('access')
  if (!code) return null
  params.delete('access')
  const rest = params.toString()
  window.history.replaceState(
    null,
    '',
    window.location.pathname + (rest ? `?${rest}` : '') + window.location.hash,
  )
  return code
}

interface StartResult {
  user: AuthUser | null
  notice?: string
}

// The startup request (redeem or /me) is shared across a StrictMode double effect: the second
// run finds no code in the URL any more and must reuse the first run's request instead of
// racing a fresh /me against the redeem. Cleared once settled, so nothing leaks past startup.
let pendingStart: Promise<StartResult> | null = null

function startSession(): Promise<StartResult> {
  const code = takeAccessCode()
  if (!code && pendingStart) return pendingStart
  const p: Promise<StartResult> = code
    ? redeemAccessLink(code).then(
        (user) => ({ user }),
        async (e: unknown) => {
          let notice: string | undefined
          if (e instanceof ApiError && e.status === 429) notice = loginErrorMessage(e)
          else if (e instanceof ApiError && e.status === 401) notice = INVALID_LINK_NOTE
          else notice = LINK_FAILED_NOTE
          return { user: await fetchCurrentUser(), notice }
        },
      )
    : fetchCurrentUser().then((user) => ({ user }))
  pendingStart = p
  const clear = () => {
    if (pendingStart === p) pendingStart = null
  }
  p.then(clear, clear)
  return p
}

function App() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<View>({ name: 'home' })
  const [notice, setNotice] = useState<string | undefined>(undefined)
  const userRef = useRef<AuthUser | null>(null)
  userRef.current = user

  useEffect(() => {
    // A 401 from any later API call means the session is gone: back to login.
    setUnauthorizedHandler(() => {
      setUser(null)
      setView({ name: 'home' })
      setNotice(userRef.current?.guest ? GUEST_SESSION_EXPIRED_NOTE : SESSION_EXPIRED_NOTE)
    })
    let cancelled = false
    startSession()
      .then(({ user: u, notice: n }) => {
        if (cancelled) return
        if (n) setNotice(n)
        setUser(u)
      })
      .catch(() => {
        if (!cancelled) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      setUnauthorizedHandler(null)
    }
  }, [])

  function handleLoggedIn(loggedIn: AuthUser) {
    setNotice(undefined)
    setView({ name: 'home' })
    setUser(loggedIn)
  }

  async function handleLogout() {
    try {
      await logout()
    } catch {
      // A 401 here already ran the global handler; other failures: session state is unknown,
      // so leave the app logged out locally either way.
    }
    setUser(null)
    setView({ name: 'home' })
  }

  if (loading) return <p className="app-main muted">Loading …</p>

  const showLegal = view.name === 'impressum' || view.name === 'datenschutz'

  let content
  if (showLegal) {
    content = (
      <>
        {user === null && (
          <button className="btn-link" onClick={() => setView({ name: 'home' })}>
            <span aria-hidden="true">← </span>Back to login
          </button>
        )}
        <div className="card">{view.name === 'impressum' ? <ImpressumPage /> : <DatenschutzPage />}</div>
      </>
    )
  } else if (user === null) {
    content = <LoginPage onLoggedIn={handleLoggedIn} navigate={setView} notice={notice} />
  } else if (view.name === 'portfolio') {
    content = <PortfolioPage user={user} navigate={setView} />
  } else if (view.name === 'research') {
    content = <ResearchOverviewPage user={user} navigate={setView} />
  } else if (view.name === 'accessLinks' && user.role === 'ADMIN') {
    content = <AccessLinksPage />
  } else if (view.name === 'researchDetail') {
    content = <ResearchDetailPage user={user} isin={view.isin} navigate={setView} />
  } else {
    content = <StartPage navigate={setView} />
  }

  return (
    <div className="app">
      {user !== null && (
        <header className="app-header">
          <div className="app-header__inner">
            <button className="btn-link brand" onClick={() => setView({ name: 'home' })}>
              Value Screener
            </button>
            <nav>
              <button
                className="btn-link"
                aria-current={view.name === 'portfolio' ? 'page' : undefined}
                onClick={() => setView({ name: 'portfolio' })}
              >
                Portfolio
              </button>
              <button
                className="btn-link"
                aria-current={view.name === 'research' || view.name === 'researchDetail' ? 'page' : undefined}
                onClick={() => setView({ name: 'research' })}
              >
                Research
              </button>
              {user.role === 'ADMIN' && (
                <button
                  className="btn-link"
                  aria-current={view.name === 'accessLinks' ? 'page' : undefined}
                  onClick={() => setView({ name: 'accessLinks' })}
                >
                  Access links
                </button>
              )}
            </nav>
            <span className="user-chip">
              {user.guest ? 'Guest' : `${user.username} (${user.role})`}
            </span>
            <button onClick={handleLogout}>Log out</button>
          </div>
        </header>
      )}
      <main className="app-main">{content}</main>
      <Footer navigate={setView} />
    </div>
  )
}

export default App
