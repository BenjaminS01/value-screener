import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ImpressumPage } from './ImpressumPage'
import { OPERATOR } from './operator'

describe('ImpressumPage', () => {
  it('renders the Impressum heading', () => {
    render(<ImpressumPage />)

    expect(screen.getByRole('heading', { name: 'Impressum' })).toBeInTheDocument()
  })

  it('shows the operator contact and no placeholders', () => {
    const { container } = render(<ImpressumPage />)

    expect(screen.getByRole('link', { name: OPERATOR.email })).toHaveAttribute('href', `mailto:${OPERATOR.email}`)
    expect(container.textContent).not.toMatch(/\[/)
  })
})
