import { useCallback, useEffect, useState } from 'react'
import { writeErrorText } from '../api/errorText'
import { AuthUser } from '../api/authApi'
import { AdminPosition, fetchPortfolio, Position } from '../api/portfolioApi'
import { fetchAllSnapshots } from '../api/researchApi'
import { AddPositionForm } from '../components/AddPositionForm'
import { AdminPositionRow } from '../components/AdminPositionRow'
import { Navigate } from '../navigation'

interface PortfolioPageProps {
  user: AuthUser
  navigate: Navigate
}

export function PortfolioPage({ user, navigate }: PortfolioPageProps) {
  const [positions, setPositions] = useState<Position[]>([])
  const [researchedIsins, setResearchedIsins] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [writeMessage, setWriteMessage] = useState<string | null>(null)
  const isAdmin = user.role === 'ADMIN'

  const loadPositions = useCallback(() => {
    fetchPortfolio()
      .then((rows) => {
        setError(null)
        setPositions(rows)
      })
      .catch((err: unknown) => setError(writeErrorText(err)))
  }, [])

  useEffect(() => {
    loadPositions()
    fetchAllSnapshots()
      .then((snapshots) => setResearchedIsins(new Set(snapshots.map((s) => s.isin))))
      .catch(() => setResearchedIsins(new Set()))
  }, [loadPositions])

  function handleChanged(conflictMessage?: string) {
    setWriteMessage(conflictMessage ?? null)
    loadPositions()
  }

  function openPosition(isin: string) {
    if (researchedIsins.has(isin)) {
      setNotice(null)
      navigate({ name: 'researchDetail', isin })
    } else {
      setNotice('Not researched yet')
    }
  }

  return (
    <section>
      <h1>Portfolio</h1>
      {notice && <p className="notice">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      {writeMessage && <p role="alert">{writeMessage}</p>}
      <div className="card">
        <h2>Holdings</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Ticker</th>
                <th>Group</th>
                {isAdmin && (
                  <>
                    <th>Quantity</th>
                    <th>Entry price</th>
                    <th>Purchase date</th>
                    <th>Actions</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {positions.map((position) =>
                isAdmin ? (
                  <AdminPositionRow
                    key={position.isin}
                    position={position as AdminPosition}
                    onOpen={openPosition}
                    onChanged={handleChanged}
                  />
                ) : (
                  // The whole row opens the detail; the button keeps keyboard access and has no own onClick,
                  // its click bubbles to the row, so it fires once.
                  <tr key={position.isin} className="row-link" onClick={() => openPosition(position.isin)}>
                    <td>
                      <button type="button" className="btn-link">
                        {position.companyName}
                      </button>
                    </td>
                    <td>{position.ticker}</td>
                    <td>{position.group ? position.group.name : '—'}</td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      </div>
      {isAdmin && (
        <div className="card">
          <h2>Buy position</h2>
          <AddPositionForm onAdded={handleChanged} />
        </div>
      )}
    </section>
  )
}
