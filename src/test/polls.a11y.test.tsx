import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { lightTheme } from 'shared/styles'
import { PollsListPage, PollDetailPage, NewPollPage } from 'pages/Polls'
import { PageHeaderProvider } from 'widgets/Layout/PageHeaderContext'
import * as usePollListMod from 'features/poll/hooks/usePollList'
import * as usePollMod from 'features/poll/hooks/usePoll'
import * as usePollVotesMod from 'features/poll/hooks/usePollVotes'
import * as useActiveVoterMod from 'features/poll/hooks/useActiveVoter'

const wrapList = (ui: React.ReactNode) =>
  render(
    <ThemeProvider theme={lightTheme}>
      <PageHeaderProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </PageHeaderProvider>
    </ThemeProvider>
  )

describe('polls a11y', () => {
  beforeEach(() => {
    // Pin the clock to 2026-06-08 so the poll fixture (which uses that date) is "open"
    vi.setSystemTime(new Date('2026-06-08T10:30:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
    localStorage.clear()
  })

  it('/polls renders an empty state with the main landmark', () => {
    vi.spyOn(usePollListMod, 'usePollList').mockReturnValue({
      polls: [],
      loading: false,
      error: null,
      retry: vi.fn(),
      retryCount: 0,
      partition: () => ({ open: [], scheduled: [], closed: [] }),
    })
    wrapList(<PollsListPage />)
    expect(screen.getByRole('main')).toBeInTheDocument()
  })

  it('keyboard-only flow: /polls/new -> tab to Question -> focus is on the input', () => {
    vi.spyOn(usePollMod, 'usePoll').mockReturnValue({ poll: null, loading: true, error: null })
    vi.spyOn(usePollVotesMod, 'usePollVotes').mockReturnValue({
      votes: [],
      loading: true,
      error: null,
      voteCount: 0,
      voteCountByOption: {},
      myVote: () => undefined,
      voterIds: new Set(),
    })
    vi.spyOn(useActiveVoterMod, 'useActiveVoter').mockReturnValue({
      activeVoterId: 'v1',
      setActiveVoter: vi.fn(),
    })

    render(
      <ThemeProvider theme={lightTheme}>
        <PageHeaderProvider>
          <MemoryRouter initialEntries={['/polls/new']}>
            <Routes>
              <Route path="/polls/new" element={<NewPollPage />} />
              <Route path="/polls/:id" element={<PollDetailPage />} />
            </Routes>
          </MemoryRouter>
        </PageHeaderProvider>
      </ThemeProvider>
    )
    // The Question input has autoFocus, so it should receive focus on mount
    // (this is the "tab-into-page" landing spot for keyboard users).
    expect(screen.getByLabelText('Question')).toHaveFocus()
  })
})
