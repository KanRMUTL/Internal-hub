import styled from 'styled-components'
import type { PollStatus } from '../model/pollTypes'

const Pill = styled.span<{ $status: PollStatus }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: ${({ theme }) => theme.fontSizes.caption};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: ${({ theme, $status }) =>
    $status === 'open' ? theme.colors.interactive : theme.colors.grey[500]};
  background: ${({ theme, $status }) =>
    $status === 'open' ? theme.colors.hover : theme.colors.grey[100]};
`

const Dot = styled.span<{ $status: PollStatus }>`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${({ theme, $status }) =>
    $status === 'open' ? theme.colors.interactive : theme.colors.grey[400]};
`

const labels: Record<PollStatus, string> = {
  open: 'Open',
  scheduled: 'Scheduled',
  closed: 'Closed',
}

export const PollStatusBadge = ({ status }: { status: PollStatus }) => (
  <Pill $status={status} role="status" aria-label={`Poll status: ${labels[status]}`}>
    <Dot $status={status} aria-hidden="true" />
    {labels[status]}
  </Pill>
)
