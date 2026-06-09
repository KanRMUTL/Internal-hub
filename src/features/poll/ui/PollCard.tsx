import styled from 'styled-components'
import { Link } from 'react-router-dom'
import { PollStatusBadge } from './PollStatusBadge'
import { formatTimeRemaining, formatAbsolute } from './timeFormat'
import type { Poll, PollStatus } from '../model/pollTypes'

const Card = styled(Link)`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  background: ${({ theme }) => theme.background.surface};
  border: 1px solid ${({ theme }) => theme.colors.grey[100]};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  text-decoration: none;
  color: ${({ theme }) => theme.text};
  transition:
    border-color 180ms ${({ theme }) => theme.motion.easing.easeOut},
    transform 180ms ${({ theme }) => theme.motion.easing.easeOut};

  &:hover { border-color: ${({ theme }) => theme.colors.grey[200]}; }
  &:focus-visible { outline: none; box-shadow: ${({ theme }) => theme.shadow.focusVisible}; }

  @media (prefers-reduced-motion: reduce) { transition: none; }
`

const Header = styled.header`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.md};
`

const Question = styled.h3`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.base};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: -0.01em;
  line-height: 1.35;
  text-wrap: balance;
`

const Meta = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  font-size: ${({ theme }) => theme.fontSizes.caption};
  color: ${({ theme }) => theme.colors.grey[500]};
  font-variant-numeric: tabular-nums;
`

interface PollCardProps {
  poll: Poll
  status: PollStatus
  voteCount: number
  totalVoters: number
  now: Date
}

export const PollCard = ({ poll, status, voteCount, totalVoters, now }: PollCardProps) => {
  const timeCopy =
    status === 'open'
      ? `Ends ${formatTimeRemaining(new Date(poll.endAt), now)}`
      : status === 'scheduled'
        ? `Starts ${formatTimeRemaining(new Date(poll.startAt), now)}`
        : `Closed ${formatAbsolute(new Date(poll.endAt))}`

  return (
    <Card to={`/polls/${poll.id}`} aria-label={`Open poll: ${poll.question}`}>
      <Header>
        <Question>{poll.question}</Question>
        <PollStatusBadge status={status} />
      </Header>
      <Meta>
        <span>{voteCount} of {totalVoters} voted</span>
        <span>{timeCopy}</span>
      </Meta>
    </Card>
  )
}
