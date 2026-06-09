import { useEffect, useState } from 'react'
import styled from 'styled-components'
import { Link, useLocation } from 'react-router-dom'
import { collection, onSnapshot, query, type DocumentData, type Query } from 'firebase/firestore'
import { DataBoundary, LiveRegion } from 'shared/ui'
import { useTickingNow } from 'shared/hooks'
import { usePageHeader } from 'widgets/Layout'
import { usePollList, POLL_COLLECTION } from 'features/poll'
import { PollList } from 'features/poll/ui'
import { db } from 'shared/config/firebase'

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.lg};
`

const Cta = styled(Link)`
  position: fixed;
  right: ${({ theme }) => theme.spacing.xl};
  bottom: ${({ theme }) => theme.spacing.xl};
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  height: 48px;
  padding: 0 ${({ theme }) => theme.spacing.lg};
  background: ${({ theme }) => theme.colors.primary};
  color: ${({ theme }) => theme.colors.white};
  border-radius: 999px;
  text-decoration: none;
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  box-shadow: 0 4px 12px ${({ theme }) => theme.colors.focusRing};

  &:focus-visible {
    outline: none;
    box-shadow: ${({ theme }) => theme.shadow.focusVisible};
  }
`

const Header = styled.header`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.md};
`

const Title = styled.h1`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes['2xl']};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: -0.025em;
`

export const PollsListPage = () => {
  const { polls, loading, error } = usePollList()
  const { setSlots, clearSlots } = usePageHeader()
  const location = useLocation()
  const [voteCounts, setVoteCounts] = useState<Record<string, number>>({})
  const [totalVoters, setTotalVoters] = useState<Record<string, number>>({})
  const [announce, setAnnounce] = useState('')

  useEffect(() => {
    setSlots({})
    return clearSlots
  }, [setSlots, clearSlots])

  // Subscribe to vote counts per poll (lightweight: just count, not full vote data).
  useEffect(() => {
    if (polls.length === 0) return
    const unsubs = polls.map((p) => {
      const q: Query<DocumentData> = query(collection(db, POLL_COLLECTION, p.id, 'votes'))
      return onSnapshot(q, (snap) => {
        setVoteCounts((prev) => ({ ...prev, [p.id]: snap.size }))
        setTotalVoters((prev) => ({ ...prev, [p.id]: p.voters.length }))
      })
    })
    return () => {
      unsubs.forEach((u) => u())
    }
  }, [polls])

  // Announce new poll when navigating to /polls after creating
  useEffect(() => {
    const state = location.state as { newPollQuestion?: string } | null
    if (state?.newPollQuestion) {
      setAnnounce(`New poll: ${state.newPollQuestion}`)
      window.history.replaceState({}, '')
    }
  }, [location.state])

  const now = useTickingNow()

  return (
    <main id="main-content" role="main">
      <Wrap>
        <Header>
          <Title>Polls</Title>
        </Header>
        <DataBoundary
          loading={loading}
          error={error}
          loadingMessage="Loading polls…"
          errorMessage="Failed to load polls."
        >
          <PollList polls={polls} voteCounts={voteCounts} totalVoters={totalVoters} now={now} />
        </DataBoundary>
        <Cta to="/polls/new" aria-label="Create a new poll">
          + New poll
        </Cta>
        <LiveRegion message={announce} />
      </Wrap>
    </main>
  )
}

export default PollsListPage
