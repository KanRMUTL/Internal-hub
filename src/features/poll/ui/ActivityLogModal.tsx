import styled from 'styled-components'
import { Modal } from 'shared/ui'
import Avatar from 'shared/ui/Avatar'
import { usePollActivityLogs } from '../hooks/usePollActivityLogs'
import { usePoll } from '../hooks/usePoll'
import type { PollActivityType } from '../model/activityLogTypes'
import { CheckCircle, Eye, PlusCircle, RotateCcw, XCircle, Clock } from 'lucide-react'
import dayjs from 'dayjs'

interface ActivityLogModalProps {
  isOpen: boolean
  onClose: () => void
  pollId: string
}

const ACTIVITY_CONFIG: Record<PollActivityType, { label: string; icon: typeof CheckCircle; color: string }> = {
  poll_created: { label: 'Poll created', icon: PlusCircle, color: '#10b981' },
  vote_cast: { label: 'Vote cast', icon: CheckCircle, color: '#3b82f6' },
  vote_changed: { label: 'Vote changed', icon: RotateCcw, color: '#f59e0b' },
  poll_viewed: { label: 'Poll viewed', icon: Eye, color: '#6b7280' },
  poll_closed: { label: 'Poll closed', icon: XCircle, color: '#ef4444' },
}

const Timeline = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  min-height: 200px;
`

const LogItem = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.sm} 0;
  border-bottom: 1px solid ${({ theme }) => theme.colors.grey[100]};

  &:last-child {
    border-bottom: none;
  }

  ${({ theme }) =>
    theme.mode === 'dark' &&
    `
    border-bottom-color: ${theme.colors.grey[700]};
  `}
`

const IconWrap = styled.div<{ $color: string }>`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${({ $color }) => $color}20;
  color: ${({ $color }) => $color};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`

const VoteAvatar = styled.div`
  width: 32px;
  height: 32px;
  flex-shrink: 0;
`

const LogContent = styled.div`
  flex: 1;
  min-width: 0;
`

const LogName = styled.div`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeight.medium};
  color: ${({ theme }) => theme.text};
`

const LogChoice = styled.div`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.grey[500]};
  margin-top: 1px;
`

const LogTime = styled.div`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.grey[400]};
  white-space: nowrap;
  flex-shrink: 0;
`

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  color: ${({ theme }) => theme.colors.grey[400]};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  gap: ${({ theme }) => theme.spacing.sm};
`

const LoadingState = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  color: ${({ theme }) => theme.colors.grey[400]};
  font-size: ${({ theme }) => theme.fontSizes.sm};
`

export const ActivityLogModal = ({ isOpen, onClose, pollId }: ActivityLogModalProps) => {
  const { logs, loading, error } = usePollActivityLogs(pollId)
  const { poll } = usePoll(pollId)

  const resolveOptions = (optionIds: string[]): string => {
    if (!poll) return optionIds.join(', ')
    return optionIds
      .map((id) => poll.options.find((o) => o.id === id)?.label)
      .filter(Boolean)
      .join(', ')
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} $size="md" $width="25vw" title="Activity Log">
      {loading ? (
        <LoadingState>Loading activity...</LoadingState>
      ) : error ? (
        <EmptyState>Failed to load activity logs.</EmptyState>
      ) : logs.length === 0 ? (
        <EmptyState>
          <Clock size={32} />
          No activity yet.
        </EmptyState>
      ) : (
        <Timeline>
          {logs.map((log) => {
            const isVote = log.activityType === 'vote_cast' || log.activityType === 'vote_changed'

            if (isVote) {
              const optionLabels = resolveOptions((log.metadata?.optionIds as string[]) ?? [])
              return (
                <LogItem key={log.id}>
                  <VoteAvatar>
                    <Avatar name={log.displayName ?? 'Anonymous'} $size="sm" />
                  </VoteAvatar>
                  <LogContent>
                    <LogName>{log.displayName ?? 'Anonymous'}</LogName>
                    <LogChoice>{optionLabels}</LogChoice>
                  </LogContent>
                  <LogTime>{dayjs(log.timestamp).format('MMM D, h:mm A')}</LogTime>
                </LogItem>
              )
            }

            const config = ACTIVITY_CONFIG[log.activityType]
            const Icon = config.icon
            return (
              <LogItem key={log.id}>
                <IconWrap $color={config.color}>
                  <Icon size={16} />
                </IconWrap>
                <LogContent>
                  <LogName>{config.label}</LogName>
                  {log.displayName && <LogChoice>{log.displayName}</LogChoice>}
                </LogContent>
                <LogTime>{dayjs(log.timestamp).format('MMM D, h:mm A')}</LogTime>
              </LogItem>
            )
          })}
        </Timeline>
      )}
    </Modal>
  )
}
