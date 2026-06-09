import styled from 'styled-components'
import { MemberChipModern } from 'features/member-management'
import { memberAvatarBackground } from 'entities/member'
import type { PollOption, PollVote } from '../model/pollTypes'

const Row = styled.li`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.md} 0;
`

const TopLine = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.md};
`

const Label = styled.span<{ $isLeading: boolean }>`
  font-size: ${({ theme }) => theme.fontSizes.base};
  font-weight: ${({ theme, $isLeading }) => ($isLeading ? theme.fontWeight.semibold : theme.fontWeight.normal)};
  color: ${({ theme }) => theme.text};
`

const Count = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.caption};
  color: ${({ theme }) => theme.colors.grey[500]};
  font-variant-numeric: tabular-nums;
`

const Track = styled.div`
  position: relative;
  height: 8px;
  background: ${({ theme }) => theme.colors.grey[100]};
  border-radius: 999px;
  overflow: hidden;
`

const Fill = styled.div<{ $width: number; $isLeading: boolean }>`
  position: absolute;
  inset: 0 auto 0 0;
  width: ${({ $width }) => `${Math.max(0, Math.min(100, $width))}%`};
  background: ${({ theme, $isLeading }) => ($isLeading ? theme.colors.interactive : theme.colors.grey[300])};
  transition: width 240ms ${({ theme }) => theme.motion.easing.easeOut};
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

const Rail = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: ${({ theme }) => theme.spacing.xs} 0 0;
  padding: 0;
  list-style: none;
`

interface OptionResultProps {
  option: PollOption
  voteCount: number
  totalVotes: number
  isLeading: boolean
  showVoters: boolean
  voters: PollVote[]
}

export const OptionResult = ({ option, voteCount, totalVotes, isLeading, showVoters, voters }: OptionResultProps) => {
  const percent = totalVotes > 0 ? (voteCount / totalVotes) * 100 : 0
  const ariaLabel = `${option.label}, ${voteCount} ${voteCount === 1 ? 'vote' : 'votes'}, ${Math.round(percent)} percent${isLeading ? ', leading' : ''}`
  return (
    <Row aria-label={ariaLabel}>
      <TopLine>
        <Label $isLeading={isLeading}>{option.label}</Label>
        <Count>{voteCount}</Count>
      </TopLine>
      <Track>
        <Fill $width={percent} $isLeading={isLeading} aria-hidden="true" />
      </Track>
      {showVoters && voters.length > 0 && (
        <Rail aria-label={`Voters who picked ${option.label}`}>
          {voters.map((v) => {
            const displayName = v.displayName ?? 'Anonymous'
            return (
              <li key={v.id} aria-label={`${displayName} voted for ${option.label}`}>
                <MemberChipModern name={displayName} color={memberAvatarBackground(displayName)} isActive />
              </li>
            )
          })}
        </Rail>
      )}
    </Row>
  )
}
