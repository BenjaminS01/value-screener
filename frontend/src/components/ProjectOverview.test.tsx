import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ProjectOverview } from './ProjectOverview'

describe('ProjectOverview', () => {
  it('shows the title and the three tiles', () => {
    render(<ProjectOverview />)
    expect(screen.getByRole('heading', { level: 1, name: 'Value Screener' })).toBeInTheDocument()
    for (const name of ['Portfolio', 'Research', 'Tech']) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    }
  })

  it('links to the source code on GitHub in a new tab', () => {
    render(<ProjectOverview />)
    const link = screen.getByRole('link', { name: 'Source code on GitHub' })
    expect(link).toHaveAttribute('href', 'https://github.com/BenjaminS01/value-screener')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('without navigate the tiles are plain text', () => {
    render(<ProjectOverview />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('with navigate a click anywhere on a tile opens its page, once', () => {
    const navigate = vi.fn()
    render(<ProjectOverview navigate={navigate} />)
    fireEvent.click(screen.getByText(/personal portfolio/))
    expect(navigate).toHaveBeenCalledWith({ name: 'portfolio' })
    fireEvent.click(screen.getByRole('button', { name: 'Research' }))
    expect(navigate).toHaveBeenLastCalledWith({ name: 'research' })
    expect(navigate).toHaveBeenCalledTimes(2)
  })

  it('the Tech tile is not clickable', () => {
    const navigate = vi.fn()
    render(<ProjectOverview navigate={navigate} />)
    fireEvent.click(screen.getByText(/Java 21/))
    expect(navigate).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Tech' })).not.toBeInTheDocument()
  })
})
