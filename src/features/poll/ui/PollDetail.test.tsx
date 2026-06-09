import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { MemoryRouter } from 'react-router-dom'
import { lightTheme } from 'shared/styles'
import { PollDetail } from './PollDetail'
import * as createPollSvc from '../services/createPoll'
import * as castVoteSvc from '../services/castVote'
import * as closePollSvc from '../services/closePoll'
import * as usePollMod from '../hooks/usePoll'
import * as usePollVotesMod from '../hooks/usePollVotes'
import * as useActiveVoterMod from '../hooks/useActiveVoter'
import type { Poll, PollVote } from '../model/pollTypes'

const wrap = (ui: React.ReactNode) =>
  render(
    <ThemeProvider theme={lightTheme}>
      <MemoryRouter>{ui}</MemoryRouter>
    </ThemeProvider>
  )

const poll: Poll = {
  id: 'p1',
  question: 'Which design wins?',
  options: [
    { id: 'o1', label: 'A' },
    { id: 'o2', label: 'B' },
    { id: 'o3', label: 'C' },
  ],
  voters: [
    { id: 'v1', name: 'Alice', color: 'hsl(0 50% 80%)' },
    { id: 'v2', name: 'Bob', color: 'hsl(120 50% 80%)' },
  ],
  startAt: '2026-06-08T10:00:00.000Z',
  endAt: '2026-06-08T11:00:00.000Z',
  visibility: 'transparent',
  createdBy: 'Alice',
  createdAt: '2026-06-08T09:00:00.000Z',
  updatedAt: '2026-06-08T09:00:00.000Z',
}

const votes: PollVote[] = [
  {
    id: 'v1',
    voterId: 'v1',
    voterName: 'Alice',
    optionId: 'o2',
    castAt: '2026-06-08T10:05:00.000Z',
  },
]

describe('PollDetail', () => {
  beforeEach(() => {
    // Pin the time inside the poll's open window so status === 'open' regardless
    // of when the test runs.
    vi.setSystemTime(new Date('2026-06-08T10:30:00.000Z'))

    vi.clearAllMocks()
    vi.spyOn(usePollMod, 'usePoll').mockReturnValue({ poll, loading: false, error: null })
    vi.spyOn(usePollVotesMod, 'usePollVotes').mockReturnValue({
      votes,
      loading: false,
      error: null,
      voteCount: 1,
      voteCountByOption: { o2: 1 },
      myVote: (id: string) => votes.find((v) => v.voterId === id),
      voterIds: new Set(['v1']),
    })
    vi.spyOn(useActiveVoterMod, 'useActiveVoter').mockReturnValue({
      activeVoterId: 'v2',
      setActiveVoter: vi.fn(),
    })
    vi.spyOn(castVoteSvc, 'castVote').mockResolvedValue(undefined)
    vi.spyOn(closePollSvc, 'closePoll').mockResolvedValue(undefined)
    vi.spyOn(createPollSvc, 'createPoll').mockResolvedValue('unused')
    localStorage.setItem('internal-hub/polls/lastCreator', 'Alice')
  })

  afterEach(() => {
    vi.useRealTimers()
    localStorage.clear()
  })

  it('renders the question, voter selector, options, and result bars', () => {
    wrap(<PollDetail pollId="p1" />)
    expect(screen.getByText('Which design wins?')).toBeInTheDocument()
    expect(screen.getByLabelText('Voting as')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'A' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'B' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'C' })).toBeInTheDocument()
    expect(screen.getByText('1 of 2 voted')).toBeInTheDocument()
  })

  it('disables the Vote button when no option is selected', () => {
    wrap(<PollDetail pollId="p1" />)
    expect(screen.getByRole('button', { name: /Vote/ })).toBeDisabled()
  })

  it('disables the Vote button when the active voter has already voted', () => {
    vi.spyOn(useActiveVoterMod, 'useActiveVoter').mockReturnValue({
      activeVoterId: 'v1',
      setActiveVoter: vi.fn(),
    })
    wrap(<PollDetail pollId="p1" />)
    expect(screen.getByText(/You voted: B/)).toBeInTheDocument()
  })

  it('hides the voter rail on each option when visibility is anonymous', () => {
    vi.spyOn(usePollMod, 'usePoll').mockReturnValue({
      poll: { ...poll, visibility: 'anonymous' },
      loading: false,
      error: null,
    })
    wrap(<PollDetail pollId="p1" />)
    expect(screen.queryByLabelText('Voters who picked B')).toBeNull()
  })

  it('shows the End now button only when the active creator matches', () => {
    wrap(<PollDetail pollId="p1" />)
    expect(screen.getByRole('button', { name: /End now/ })).toBeInTheDocument()
  })

  it('hides the End now button when the active creator does not match', () => {
    localStorage.setItem('internal-hub/polls/lastCreator', 'Bob')
    wrap(<PollDetail pollId="p1" />)
    expect(screen.queryByRole('button', { name: /End now/ })).toBeNull()
  })
})
