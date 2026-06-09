import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { lightTheme } from 'shared/styles'
import { ResultsEmptyState } from './ResultsEmptyState'

const wrap = (ui: React.ReactNode) => render(<ThemeProvider theme={lightTheme}>{ui}</ThemeProvider>)

describe('ResultsEmptyState', () => {
  it('renders the "vote to see" variant', () => {
    wrap(<ResultsEmptyState variant="vote-to-see" />)
    expect(screen.getByText(/vote to see results/i)).toBeInTheDocument()
  })

  it('renders the "hidden" variant', () => {
    wrap(<ResultsEmptyState variant="hidden" />)
    expect(screen.getByText(/results are hidden/i)).toBeInTheDocument()
  })

  it('renders the "after-close" variant', () => {
    wrap(<ResultsEmptyState variant="after-close" />)
    expect(screen.getByText(/results will appear when the poll closes/i)).toBeInTheDocument()
  })

  it('is announced via role=status (live region)', () => {
    wrap(<ResultsEmptyState variant="hidden" />)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})
