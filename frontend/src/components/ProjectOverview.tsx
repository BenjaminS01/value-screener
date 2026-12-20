import type { ReactNode } from 'react'
import type { Navigate, View } from '../navigation'

const REPO_URL = 'https://github.com/BenjaminS01/value-screener'

interface TileProps {
  title: string
  view: View
  navigate?: Navigate
  children: ReactNode
}

/**
 * With navigate (signed in) the whole card opens its page. The button in the heading has no own onClick: its click,
 * also from the keyboard, bubbles to the card, so navigation fires once.
 */
function Tile({ title, view, navigate, children }: TileProps) {
  if (!navigate) {
    return (
      <div className="card">
        <h2>{title}</h2>
        {children}
      </div>
    )
  }
  return (
    <div className="card card--link" onClick={() => navigate(view)}>
      <h2>
        <button type="button" className="tile-link">
          {title}
        </button>
      </h2>
      {children}
    </div>
  )
}

/**
 * Short, public description of the project: shown before login and on the start page. Keep it general.
 * navigate is passed only when signed in; then the Portfolio and Research tiles are clickable.
 */
export function ProjectOverview({ navigate }: { navigate?: Navigate }) {
  return (
    <div className="overview">
      <h1>Value Screener</h1>
      <p className="overview__lead">
        A research tool for value investing: checked key figures and assessments with sources, an investment thesis per
        stock, and the owner's portfolio. It does not trade and does not recommend.
      </p>
      <div className="overview__tiles">
        <Tile title="Portfolio" view={{ name: 'portfolio' }} navigate={navigate}>
          <p>
            The operator's personal portfolio, shown as an example and not as investment advice.
            Signed-in users see which stocks it contains. Quantities and prices stay private.
          </p>
        </Tile>
        <Tile title="Research" view={{ name: 'research' }} navigate={navigate}>
          <p>
            18 fixed criteria per company, from valuation and balance sheet to moat and management, each with source and
            date. Gathered with an AI assistant, reviewed by the owner, old data flagged.
          </p>
        </Tile>
        <div className="card">
          <h2>Tech</h2>
          <p>
            Java 21 · Spring Boot · React · TypeScript · AWS serverless (Lambda, DynamoDB, CloudFront) · Terraform ·
            CI/CD with GitHub Actions
          </p>
        </div>
      </div>
      <p>
        <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
          Source code on GitHub
        </a>{' '}
        <span className="muted">(external site, opens in a new tab)</span>
      </p>
    </div>
  )
}
