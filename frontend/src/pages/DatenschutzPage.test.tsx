import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DatenschutzPage } from './DatenschutzPage'

describe('DatenschutzPage', () => {
  it('shows the German text first, with the contact mail link', () => {
    render(<DatenschutzPage />)

    expect(screen.getByRole('heading', { level: 1, name: 'Datenschutzerklärung' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Deutsch' })).toHaveAttribute('aria-pressed', 'true')
    const mail = screen.getByRole('link', { name: /@/ })
    expect(mail.getAttribute('href')).toMatch(/^mailto:/)
  })

  it('switches to the English translation and back', () => {
    render(<DatenschutzPage />)

    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeInTheDocument()
    expect(screen.getByText(/Only the German version .* is\s+legally binding/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Deutsch' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Datenschutzerklärung' })).toBeInTheDocument()
  })

  it('describes the access link in both languages', () => {
    render(<DatenschutzPage />)
    expect(screen.getByText('Zugangslink:')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    expect(screen.getByText('Access link:')).toBeInTheDocument()
  })
})
