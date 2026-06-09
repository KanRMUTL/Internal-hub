import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { lightTheme } from 'shared/styles'
import { PollStatusBadge } from './PollStatusBadge'

const wrap = (ui: React.ReactNode) => render(<ThemeProvider theme={lightTheme}>{ui}</ThemeProvider>)

describe('PollStatusBadge', () => {
  it('renders the Open label for an open poll', () => {
    wrap(<PollStatusBadge status="open" />)
    expect(screen.getByText('Open')).toBeInTheDocument()
  })

  it('renders the Scheduled label for a scheduled poll', () => {
    wrap(<PollStatusBadge status="scheduled" />)
    expect(screen.getByText('Scheduled')).toBeInTheDocument()
  })

  it('renders the Closed label for a closed poll', () => {
    wrap(<PollStatusBadge status="closed" />)
    expect(screen.getByText('Closed')).toBeInTheDocument()
  })
})
