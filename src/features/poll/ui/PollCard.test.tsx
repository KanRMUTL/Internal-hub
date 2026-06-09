import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { MemoryRouter } from 'react-router-dom'
import { lightTheme } from 'shared/styles'
import { PollCard } from './PollCard'
import type { Poll } from '../model/pollTypes'

const wrap = (ui: React.ReactNode) =>
  render(
    <ThemeProvider theme={lightTheme}>
      <MemoryRouter>{ui}</MemoryRouter>
    </ThemeProvider>
  )

const basePoll: Poll = {
  id: 'p1',
  question: 'Which design wins?',
  options: [
    { id: 'o1', label: 'A' },
    { id: 'o2', label: 'B' },
    { id: 'o3', label: 'C' },
  ],
  voters: [{ id: 'v1', name: 'Alice', color: 'hsl(0 50% 80%)' }],
  startAt: '2026-06-08T10:00:00.000Z',
  endAt: '2026-06-08T11:00:00.000Z',
  visibility: 'transparent',
  createdBy: 'Alice',
  createdAt: '2026-06-08T09:00:00.000Z',
  updatedAt: '2026-06-08T09:00:00.000Z',
}

describe('PollCard', () => {
  it('renders the question and status badge', () => {
    wrap(<PollCard poll={basePoll} status="open" voteCount={2} totalVoters={5} now={new Date('2026-06-08T10:30:00.000Z')} />)
    expect(screen.getByText('Which design wins?')).toBeInTheDocument()
    expect(screen.getByText('Open')).toBeInTheDocument()
  })

  it('shows the vote count "X of N voted"', () => {
    wrap(<PollCard poll={basePoll} status="open" voteCount={2} totalVoters={5} now={new Date('2026-06-08T10:30:00.000Z')} />)
    expect(screen.getByText('2 of 5 voted')).toBeInTheDocument()
  })

  it('shows "Ends in mm:ss" for an open poll under 1h', () => {
    wrap(<PollCard poll={basePoll} status="open" voteCount={0} totalVoters={1} now={new Date('2026-06-08T10:30:00.000Z')} />)
    expect(screen.getByText(/Ends in 30:00/)).toBeInTheDocument()
  })

  it('shows "Starts in mm:ss" for a scheduled poll under 1h', () => {
    wrap(<PollCard poll={basePoll} status="scheduled" voteCount={0} totalVoters={1} now={new Date('2026-06-08T09:30:00.000Z')} />)
    expect(screen.getByText(/Starts in 30:00/)).toBeInTheDocument()
  })

  it('navigates to the poll detail on click', () => {
    wrap(<PollCard poll={basePoll} status="open" voteCount={0} totalVoters={1} now={new Date('2026-06-08T10:30:00.000Z')} />)
    const link = screen.getByRole('link', { name: /Which design wins/ })
    expect(link).toHaveAttribute('href', '/polls/p1')
    fireEvent.click(link)
  })
})
