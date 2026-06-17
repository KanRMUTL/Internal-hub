import { useState, useMemo } from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import { Button, FlashAlert, LiveRegion } from 'shared/ui'
import { useTickingNow } from 'shared/hooks'
import { usePoll, usePollVotes, useCastVote, useClosePoll } from '../hooks'
import { pollStatus } from '../model/pollStatus'
import { PollStatusBadge } from './PollStatusBadge'
import { OptionTile } from './OptionTile'
import { OptionCheckbox } from './OptionCheckbox'
import { OptionResult } from './OptionResult'
import { DisplayNameInput } from './DisplayNameInput'
import { ResultsEmptyState } from './ResultsEmptyState'
import { ConfirmClosePollModal } from './ConfirmClosePollModal'
import type { Poll, PollStatus, PollVisibility, PollVote } from '../model/pollTypes'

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
  border: 1px solid ${({ theme }) => theme.colors.border.subtle};
  border-radius: ${({ theme }) => theme.borderRadius.xl};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
`

const TopBar = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
`

const ActivityButton = styled.button`
  margin-left: auto;
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.md}`};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeight.medium};
  color: ${({ theme }) => theme.colors.grey[500]};
  background: transparent;
  border: 1px solid ${({ theme }) => theme.colors.grey[200]};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    background: ${({ theme }) => theme.colors.grey[50]};
    color: ${({ theme }) => theme.text};
  }

  ${({ theme }) =>
    theme.mode === 'dark' &&
    `
    border-color: ${theme.colors.grey[700]};
    color: ${theme.colors.grey[400]};
    &:hover {
      background: ${theme.colors.grey[800]};
      color: ${theme.text};
    }
  `}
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
  onShowActivityLog?: () => void
}

const safeStatus = (poll: Poll, now: Date): PollStatus => {
  try {
    return pollStatus(poll, now)
  } catch {
    return 'closed' as const
  }
}

const DISPLAY_NAME_LS_KEY = 'internal-hub/polls/displayName'

// Decide which result variant to show, given the visibility rules and
// the current runtime state. Returns the variant name OR 'results' (i.e.,
// show the full results list — caller renders normally).
const resultVariant = (
  visibility: PollVisibility,
  hasVoted: boolean,
  status: PollStatus
): 'results' | 'vote-to-see' | 'hidden' | 'after-close' => {
  if (visibility.when === 'hidden') return 'hidden'
  if (visibility.when === 'after-vote' && !hasVoted) return 'vote-to-see'
  if (visibility.when === 'after-close' && status !== 'closed') return 'after-close'
  return 'results'
}

export const PollDetail = ({ pollId, onShowActivityLog }: PollDetailProps) => {
  const { poll, loading, error } = usePoll(pollId)
  const { votes, voteCount, voteCountByOption, myVote, hasVoted } = usePollVotes(pollId)
  const now = useTickingNow()
  const status = useMemo(() => (poll ? safeStatus(poll, now) : null), [poll, now])

  const [displayName, setDisplayName] = useState<string>(() => {
    try {
      return localStorage.getItem(DISPLAY_NAME_LS_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([])
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [flash, setFlash] = useState<{ type: 'danger' | 'success'; message: string } | null>(null)

  const { cast, isCasting } = useCastVote({
    pollId,
    status: status ?? 'open',
    singleChoice: poll?.singleChoice ?? true,
    displayName: displayName || null,
    votes,
  })

  const activeCreator = displayName || ''
  const { close, isClosing } = useClosePoll({ pollId, createdBy: poll?.createdBy ?? '', activeCreator })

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
        <Link to="/polls/new" style={{ textDecoration: 'none' }}>
          <Button $variant="primary" $size="md">
            + New poll
          </Button>
        </Link>
      </Card>
    )
  }

  const maxCount = Math.max(0, ...Object.values(voteCountByOption))
  const variant = resultVariant(poll.visibility, hasVoted, status ?? 'open')
  const resultsVisible = variant === 'results'

  const toggleOption = (id: string) => {
    setSelectedOptionIds((prev) =>
      poll.singleChoice ? [id] : prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleVote = async () => {
    if (selectedOptionIds.length === 0) return
    try {
      await cast(selectedOptionIds)
      setSelectedOptionIds([])
      const count = selectedOptionIds.length
      setFlash({
        type: 'success',
        message: hasVoted ? 'Vote updated' : count > 1 ? `Vote recorded for ${count} options` : 'Vote recorded',
      })
    } catch (e) {
      setFlash({ type: 'danger', message: e instanceof Error ? e.message : 'Vote failed' })
    }
  }

  const handleConfirmClose = async () => {
    try {
      await close()
      setConfirmOpen(false)
      setFlash({ type: 'success', message: 'Poll ended' })
    } catch (e) {
      setFlash({ type: 'danger', message: e instanceof Error ? e.message : 'Could not end poll' })
    }
  }

  const voteDisabled = isCasting || status !== 'open' || selectedOptionIds.length === 0

  const voteButtonLabel = isCasting
    ? 'Voting…'
    : selectedOptionIds.length > 1
      ? `Vote for ${selectedOptionIds.length}`
      : hasVoted
        ? 'Change vote'
        : 'Vote'

  return (
    <>
      <Card>
        <TopBar>
          <PollStatusBadge status={status ?? 'open'} />
          <Footnote>
            {status === 'open' && 'Open for voting'}
            {status === 'scheduled' && 'Starts soon'}
            {status === 'closed' && 'Voting closed'}
          </Footnote>
          {onShowActivityLog && <ActivityButton onClick={onShowActivityLog}>View activity log</ActivityButton>}
        </TopBar>
        <Question>{poll.question}</Question>
        <DisplayNameInput value={displayName} onChange={setDisplayName} />
      </Card>
      <div style={{ height: 20 }} />
      <Wrap>
        <Card>
          <Options
            role={poll.singleChoice ? 'radiogroup' : 'group'}
            aria-label={poll.singleChoice ? 'Poll options' : 'Poll options (multi-choice)'}
          >
            {poll.options.map((o) => {
              const isSelected = selectedOptionIds.includes(o.id) || (myVote?.optionIds.includes(o.id) ?? false)
              const isLocked = hasVoted && !selectedOptionIds.includes(o.id)
              const optionDisabled = isLocked || status !== 'open'
              return poll.singleChoice ? (
                <OptionTile
                  key={o.id}
                  option={o}
                  isSelected={isSelected}
                  isDisabled={optionDisabled}
                  onSelect={() => !optionDisabled && toggleOption(o.id)}
                />
              ) : (
                <OptionCheckbox
                  key={o.id}
                  option={o}
                  isChecked={isSelected}
                  isDisabled={optionDisabled}
                  onToggle={() => !optionDisabled && toggleOption(o.id)}
                />
              )
            })}
          </Options>
          {myVote && (
            <Footnote>
              You voted:{' '}
              {myVote.optionIds
                .map((id) => poll.options.find((o) => o.id === id)?.label)
                .filter(Boolean)
                .join(', ')}
            </Footnote>
          )}
          <Button
            $variant="primary"
            disabled={voteDisabled}
            onClick={handleVote}
            title={voteDisabled ? (status !== 'open' ? 'Voting is not open' : 'Pick an option') : undefined}
          >
            {voteButtonLabel}
          </Button>
        </Card>

        <Card aria-label="Results">
          {resultsVisible ? (
            <>
              <Results>
                {poll.options
                  .map((o, originalIndex) => ({
                    option: o,
                    originalIndex,
                    count: voteCountByOption[o.id] ?? 0,
                  }))
                  .sort((a, b) => b.count - a.count || a.originalIndex - b.originalIndex)
                  .map(({ option: o, count }) => {
                    const optionVoters = votes.filter((v) => v.optionIds.includes(o.id))
                    return (
                      <OptionResult
                        key={o.id}
                        option={o}
                        voteCount={count}
                        totalVotes={voteCount}
                        isLeading={count > 0 && count === maxCount}
                        showVoters={poll.visibility.showVoters}
                        voters={optionVoters as PollVote[]}
                      />
                    )
                  })}
              </Results>
              {voteCount > 0 && <Footnote>{voteCount} voted</Footnote>}
            </>
          ) : (
            <ResultsEmptyState variant={variant} />
          )}
        </Card>
      </Wrap>

      {activeCreator && activeCreator === poll.createdBy && status !== 'closed' && (
        <BottomBar>
          <Button $variant="secondary" onClick={() => setConfirmOpen(true)}>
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

      <LiveRegion message={flash?.message ?? ''} />
      {flash && <FlashAlert type={flash.type} message={flash.message} visible onClose={() => setFlash(null)} />}
    </>
  )
}
