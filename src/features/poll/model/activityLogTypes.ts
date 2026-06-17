export type PollActivityType = 'poll_created' | 'vote_cast' | 'vote_changed' | 'poll_viewed' | 'poll_closed'

export interface PollActivityLog {
  id: string
  pollId: string
  activityType: PollActivityType
  deviceIdHash: string
  displayName: string | null
  timestamp: string
  metadata: Record<string, unknown>
}
