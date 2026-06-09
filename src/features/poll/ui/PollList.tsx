import styled from 'styled-components'
import { EmptyState } from 'shared/ui'
import { PollCard } from './PollCard'
import { pollStatus } from '../model/pollStatus'
import type { Poll, PollStatus } from '../model/pollTypes'

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`

const SectionHeader = styled.h2`
  margin: ${({ theme }) => theme.spacing.lg} 0 ${({ theme }) => theme.spacing.xs};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.grey[500]};
`

interface PollListProps {
  polls: Poll[]
  voteCounts: Record<string, number>
  totalVoters: Record<string, number>
  now: Date
}

const groups: { key: PollStatus; label: string }[] = [
  { key: 'open', label: 'Open' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'closed', label: 'Closed' },
]

export const PollList = ({ polls, voteCounts, totalVoters, now }: PollListProps) => {
  if (polls.length === 0) {
    return <EmptyState title="No polls yet" description="Create your first one to start a vote." />
  }

  const partitioned: Record<PollStatus, Poll[]> = { open: [], scheduled: [], closed: [] }
  for (const p of polls) {
    try {
      partitioned[pollStatus(p, now)].push(p)
    } catch {
      partitioned.closed.push(p) // malformed window — surface under Closed, do not throw
    }
  }

  return (
    <>
      {groups.map(({ key, label }) =>
        partitioned[key].length === 0 ? null : (
          <Section key={key} aria-label={label}>
            <SectionHeader>{label}</SectionHeader>
            {partitioned[key].map((p) => (
              <PollCard
                key={p.id}
                poll={p}
                status={key}
                voteCount={voteCounts[p.id] ?? 0}
                totalVoters={totalVoters[p.id] ?? p.voters.length}
                now={now}
              />
            ))}
          </Section>
        )
      )}
    </>
  )
}
