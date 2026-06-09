import { useState, useMemo } from 'react'
import styled from 'styled-components'
import { Button, FlashAlert, LiveRegion } from 'shared/ui'
import {
  usePoll,
  usePollVotes,
  useCastVote,
  useClosePoll,
  useActiveVoter,
  LAST_CREATOR_KEY,
} from '../hooks'
import { pollStatus } from '../model/pollStatus'
import { PollStatusBadge } from './PollStatusBadge'
import { OptionTile } from './OptionTile'
import { OptionResult } from './OptionResult'
import { VoterSelector } from './VoterSelector'
import { ConfirmClosePollModal } from './ConfirmClosePollModal'
import type { PollVote } from '../model/pollTypes'

const Wrap = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: ${({ theme }) => theme.spacing.xl};
  align-items: start;

  @media (max-width: 980px) {
    grid-template-columns: 1fr;
  }
`

const Card = styled.section`
  padding: ${({ theme }) => theme.spacing.lg};
  background: ${({ theme }) => theme.background.surface};
  border: 1px solid ${({ theme }) => theme.colors.grey[100]};
  border-radius: ${({ theme }) => theme.borderRadius.xl};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
`

const TopBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`

const Question = styled.h1`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.xl};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: -0.02em;
  line-height: 1.2;
  text-wrap: balance;
`

const Options = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`

const Results = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`

const Footnote = styled.div`
  font-size: ${({ theme }) => theme.fontSizes.caption};
  color: ${({ theme }) => theme.colors.grey[500]};
  font-variant-numeric: tabular-nums;
`

const BottomBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-top: ${({ theme }) => theme.spacing.md};
`

interface PollDetailProps {
  pollId: string
}

const safeStatus = (
  poll: { startAt: string; endAt: string },
  now: Date
): 'scheduled' | 'open' | 'closed' => {
  try {
    return pollStatus(poll, now)
  } catch {
    return 'closed'
  }
}

export const PollDetail = ({ pollId }: PollDetailProps) => {
  const { poll, loading, error } = usePoll(pollId)
  const { votes, voteCount, voteCountByOption, myVote, voterIds } = usePollVotes(pollId)
  const { activeVoterId, setActiveVoter } = useActiveVoter({
    pollId,
    voters: poll?.voters ?? [],
  })

  // Derive the poll status inline with the current Date — every re-render
  // (including those triggered by Firestore pushing a new poll doc, e.g.
  // when "End now" writes a new endAt) re-evaluates this with fresh "now",
  // so the badge flips to Closed immediately on the same screen.
  const status = poll ? safeStatus(poll, new Date()) : null

  const activeVoter = useMemo(
    () => (poll?.voters ?? []).find((v) => v.id === activeVoterId) ?? null,
    [poll, activeVoterId]
  )
  const myExistingVote = activeVoterId ? myVote(activeVoterId) : undefined

  const { cast, isCasting, error: castError } = useCastVote({
    pollId,
    status: status ?? 'scheduled',
    existingVoterIds: voterIds,
    voterId: activeVoterId ?? '',
    voterName: activeVoter?.name ?? '',
  })

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null)

  const activeCreator =
    typeof localStorage !== 'undefined' ? localStorage.getItem(LAST_CREATOR_KEY) ?? '' : ''
  const { close, isClosing } = useClosePoll({
    pollId,
    createdBy: poll?.createdBy ?? '',
    activeCreator,
  })

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [flash, setFlash] = useState<{ type: 'info' | 'success' | 'danger'; message: string } | null>(
    null
  )

  if (loading) {
    return <Card aria-busy="true">Loading…</Card>
  }
  if (error) {
    return <Card role="alert">Failed to load poll.</Card>
  }
  if (!poll) {
    return (
      <Card role="alert" aria-label="Poll not found">
        <h2 style={{ margin: 0 }}>Poll not found</h2>
        <Footnote>This poll doesn’t exist or has been deleted.</Footnote>
      </Card>
    )
  }

  const totalVoters = poll.voters.length
  const maxCount = Math.max(0, ...Object.values(voteCountByOption))
  const voteDisabled =
    isCasting ||
    status !== 'open' ||
    !activeVoterId ||
    !selectedOptionId ||
    Boolean(myExistingVote)

  const voteTitle = voteDisabled
    ? !activeVoterId
      ? 'Pick who you are first'
      : status !== 'open'
        ? 'Voting is not open'
        : myExistingVote
          ? 'You have already voted'
          : 'Pick an option'
    : undefined

  const handleVote = async () => {
    if (!selectedOptionId) return
    try {
      await cast(selectedOptionId)
      setSelectedOptionId(null)
      setFlash({ type: 'success', message: 'Vote recorded' })
    } catch (e) {
      setFlash({
        type: 'danger',
        message: e instanceof Error ? e.message : 'Vote failed',
      })
    }
  }

  const handleConfirmClose = async () => {
    try {
      await close()
      setConfirmOpen(false)
      setFlash({ type: 'success', message: 'Poll ended' })
    } catch (e) {
      setFlash({
        type: 'danger',
        message: e instanceof Error ? e.message : 'Could not end poll',
      })
    }
  }

  // Surface cast errors as flash messages too (e.g. ref-guard from useCastVote).
  const flashFromError = castError
    ? { type: 'danger' as const, message: castError.message }
    : null
  const activeFlash = flash ?? flashFromError

  return (
    <>
      <Card>
        <TopBar>
          <PollStatusBadge status={status ?? 'scheduled'} />
          <Footnote>
            {status === 'open' && 'Open for voting'}
            {status === 'scheduled' && 'Starts soon'}
            {status === 'closed' && 'Voting closed'}
          </Footnote>
        </TopBar>
        <Question>{poll.question}</Question>
      </Card>

      <Wrap>
        <Card>
          <VoterSelector
            id="voter"
            voters={poll.voters}
            activeVoterId={activeVoterId}
            onChange={setActiveVoter}
          />
          <Options role="radiogroup" aria-label="Poll options">
            {poll.options.map((o) => (
              <OptionTile
                key={o.id}
                option={o}
                isSelected={selectedOptionId === o.id || myExistingVote?.optionId === o.id}
                isDisabled={Boolean(myExistingVote) || status !== 'open'}
                onSelect={() => setSelectedOptionId(o.id)}
              />
            ))}
          </Options>
          {myExistingVote && (
            <Footnote>
              You voted: {poll.options.find((o) => o.id === myExistingVote.optionId)?.label}
            </Footnote>
          )}
          <Button
            $variant="primary"
            disabled={voteDisabled}
            onClick={handleVote}
            title={voteTitle}
            $loading={isCasting}
            $loadingText="Voting…"
          >
            {isCasting ? 'Voting…' : 'Vote'}
          </Button>
        </Card>

        <Card aria-label="Live results">
          <Results>
            {poll.options.map((o) => {
              const count = voteCountByOption[o.id] ?? 0
              const voters =
                poll.visibility === 'transparent' ? votes.filter((v) => v.optionId === o.id) : []
              return (
                <OptionResult
                  key={o.id}
                  option={o}
                  voteCount={count}
                  totalVotes={voteCount}
                  isLeading={count > 0 && count === maxCount}
                  isAnonymous={poll.visibility === 'anonymous'}
                  voters={voters as PollVote[]}
                />
              )
            })}
          </Results>
          <Footnote>
            {voteCount} of {totalVoters} voted
          </Footnote>
        </Card>
      </Wrap>

      {activeCreator && activeCreator === poll.createdBy && status !== 'closed' && (
        <BottomBar>
          <Button $variant="danger" onClick={() => setConfirmOpen(true)}>
            End now
          </Button>
        </BottomBar>
      )}

      <ConfirmClosePollModal
        open={confirmOpen}
        isClosing={isClosing}
        onConfirm={handleConfirmClose}
        onCancel={() => setConfirmOpen(false)}
      />

      <LiveRegion message={activeFlash?.message ?? ''} />
      {activeFlash && (
        <FlashAlert
          type={activeFlash.type}
          message={activeFlash.message}
          visible
          onClose={() => {
            setFlash(null)
          }}
        />
      )}
    </>
  )
}
