import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { MemoryRouter } from 'react-router-dom'
import { lightTheme } from 'shared/styles'
import { PollDetail } from './PollDetail'
import * as usePollMod from '../hooks/usePoll'
import * as usePollVotesMod from '../hooks/usePollVotes'
import * as useCastVoteMod from '../hooks/useCastVote'
import * as useClosePollMod from '../hooks/useClosePoll'
import type { Poll, PollVote } from '../model/pollTypes'

const wrap = (ui: React.ReactNode) =>
  render(<ThemeProvider theme={lightTheme}><MemoryRouter>{ui}</MemoryRouter></ThemeProvider>)

const poll: Poll = {
  id: 'p1',
  question: 'Which design wins?',
  options: [{ id: 'o1', label: 'A' }, { id: 'o2', label: 'B' }, { id: 'o3', label: 'C' }],
  singleChoice: true,
  visibility: { when: 'live', showVoters: true },
  timing: { startMode: 'immediate', startAt: '2026-06-09T10:00:00.000Z', endMode: 'duration', durationDays: 0, durationHours: 1, endAt: '2026-06-09T11:00:00.000Z' },
  createdBy: 'Alice',
  createdAt: '2026-06-09T09:00:00.000Z',
  updatedAt: '2026-06-09T09:00:00.000Z',
}

const votes: PollVote[] = [
  { id: 'my-device', optionIds: ['o2'], displayName: 'Alice', castAt: '2026-06-09T10:05:00.000Z' },
]

beforeEach(() => {
  // Pin the clock inside the poll's open window (10:00 - 11:00 UTC) so status
  // is 'open' regardless of when the test runs in real time. This also
  // prevents the 'after-close' empty state from collapsing to 'results'
  // when the poll is already closed.
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-06-09T10:30:00.000Z'))

  localStorage.clear()
  localStorage.setItem('internal-hub/polls/p1/hasVoted', '1')
  vi.clearAllMocks()
  vi.spyOn(usePollMod, 'usePoll').mockReturnValue({ poll, loading: false, error: null })
  vi.spyOn(usePollVotesMod, 'usePollVotes').mockReturnValue({
    votes, loading: false, error: null, voteCount: 1, voteCountByOption: { o2: 1 },
    myVote: votes[0], hasVoted: true, deviceHashes: new Set(['my-device']),
  })
  vi.spyOn(useCastVoteMod, 'useCastVote').mockReturnValue({
    cast: vi.fn().mockResolvedValue(undefined),
    isCasting: false,
    error: null,
  })
  vi.spyOn(useClosePollMod, 'useClosePoll').mockReturnValue({
    close: vi.fn().mockResolvedValue(undefined),
    isClosing: false,
    error: null,
  })
})

describe('PollDetail', () => {
  it('renders the question and the options', () => {
    wrap(<PollDetail pollId="p1" />)
    expect(screen.getByText('Which design wins?')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'A' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'B' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'C' })).toBeInTheDocument()
  })

  it('renders checkboxes (not radios) when singleChoice=false', () => {
    vi.spyOn(usePollMod, 'usePoll').mockReturnValue({ poll: { ...poll, singleChoice: false }, loading: false, error: null })
    wrap(<PollDetail pollId="p1" />)
    expect(screen.getByRole('checkbox', { name: 'A' })).toBeInTheDocument()
  })

  it('shows the "You voted: B" readout when the current device has voted', () => {
    wrap(<PollDetail pollId="p1" />)
    expect(screen.getByText(/You voted: B/)).toBeInTheDocument()
  })

  it('hides the voter rail when showVoters=false', () => {
    vi.spyOn(usePollMod, 'usePoll').mockReturnValue({ poll: { ...poll, visibility: { when: 'live', showVoters: false } }, loading: false, error: null })
    wrap(<PollDetail pollId="p1" />)
    expect(screen.queryByLabelText('Voters who picked B')).toBeNull()
  })

  it('shows the "Vote to see results" empty state when visibility=after-vote and hasVoted=false', () => {
    vi.spyOn(usePollMod, 'usePoll').mockReturnValue({ poll: { ...poll, visibility: { when: 'after-vote', showVoters: true } }, loading: false, error: null })
    vi.spyOn(usePollVotesMod, 'usePollVotes').mockReturnValue({
      votes: [], loading: false, error: null, voteCount: 0, voteCountByOption: {},
      myVote: undefined, hasVoted: false, deviceHashes: new Set(),
    })
    wrap(<PollDetail pollId="p1" />)
    expect(screen.getByText(/vote to see results/i)).toBeInTheDocument()
  })

  it('shows the "Results are hidden" empty state when visibility=hidden', () => {
    vi.spyOn(usePollMod, 'usePoll').mockReturnValue({ poll: { ...poll, visibility: { when: 'hidden', showVoters: true } }, loading: false, error: null })
    wrap(<PollDetail pollId="p1" />)
    expect(screen.getByText(/results are hidden/i)).toBeInTheDocument()
  })

  it('shows the "Results will appear when the poll closes" empty state when visibility=after-close and status=open', () => {
    vi.spyOn(usePollMod, 'usePoll').mockReturnValue({ poll: { ...poll, visibility: { when: 'after-close', showVoters: true } }, loading: false, error: null })
    wrap(<PollDetail pollId="p1" />)
    expect(screen.getByText(/results will appear when the poll closes/i)).toBeInTheDocument()
  })

  it('shows the "End now" button only for the creator', () => {
    localStorage.setItem('internal-hub/polls/displayName', 'Bob')
    wrap(<PollDetail pollId="p1" />)
    expect(screen.queryByRole('button', { name: /End now/ })).toBeNull()
  })

  afterEach(() => {
    vi.useRealTimers()
    localStorage.clear()
  })
})
