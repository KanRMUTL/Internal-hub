import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { MemoryRouter } from 'react-router-dom'
import { lightTheme } from 'shared/styles'
import { PollList } from './PollList'
import type { Poll } from '../model/pollTypes'

const wrap = (ui: React.ReactNode) =>
  render(<ThemeProvider theme={lightTheme}><MemoryRouter>{ui}</MemoryRouter></ThemeProvider>)

const mk = (id: string, over: Partial<Poll> = {}): Poll => ({
  id,
  question: `q-${id}`,
  options: [{ id: 'o1', label: 'A' }, { id: 'o2', label: 'B' }],
  voters: [{ id: 'v1', name: 'Alice', color: 'hsl(0 50% 80%)' }],
  startAt: '2026-06-08T10:00:00.000Z',
  endAt: '2026-06-08T11:00:00.000Z',
  visibility: 'transparent',
  createdBy: 'Alice',
  createdAt: '2026-06-08T09:00:00.000Z',
  updatedAt: '2026-06-08T09:00:00.000Z',
  ...over,
})

const now = new Date('2026-06-08T10:30:00.000Z')

describe('PollList', () => {
  it('renders the empty state when the list is empty', () => {
    wrap(<PollList polls={[]} voteCounts={{}} totalVoters={{}} now={now} />)
    expect(screen.getByText(/No polls yet/)).toBeInTheDocument()
  })

  it('renders an Open / Scheduled / Closed section per non-empty group', () => {
    const polls = {
      open: mk('a'),
      scheduled: mk('b', { startAt: '2026-06-09T10:00:00.000Z', endAt: '2026-06-09T11:00:00.000Z' }),
      closed: mk('c', { endAt: '2026-06-08T09:30:00.000Z' }),
    }
    wrap(
      <PollList
        polls={[polls.open, polls.scheduled, polls.closed]}
        voteCounts={{ a: 1, b: 0, c: 2 }}
        totalVoters={{ a: 5, b: 5, c: 5 }}
        now={now}
      />
    )
    expect(screen.getByRole('region', { name: 'Open' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Scheduled' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Closed' })).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Open' })).getByText('q-a')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Scheduled' })).getByText('q-b')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Closed' })).getByText('q-c')).toBeInTheDocument()
  })

  it('omits section headers for empty groups', () => {
    const polls = { open: mk('a'), scheduled: undefined, closed: undefined } as Partial<Record<'open' | 'scheduled' | 'closed', Poll>>
    wrap(
      <PollList
        polls={[polls.open!]}
        voteCounts={{ a: 1 }}
        totalVoters={{ a: 5 }}
        now={now}
      />
    )
    expect(screen.getByRole('region', { name: 'Open' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Scheduled' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Closed' })).toBeNull()
  })
})
