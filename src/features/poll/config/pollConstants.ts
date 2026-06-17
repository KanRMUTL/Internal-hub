import type { PollVisibilityWhen } from '../model/pollTypes'

export const POLL_COLLECTION = 'polls'
export const POLL_VOTES_COLLECTION = 'votes'
export const POLL_ACTIVITY_COLLECTION = 'activity_logs'

export const POLL_VISIBILITIES: readonly PollVisibilityWhen[] = ['live', 'after-vote', 'hidden', 'after-close'] as const

export const MIN_OPTIONS = 2
export const MAX_OPTIONS = 100

export const MAX_QUESTION_LENGTH = 140

export const POLL_DURATION_DEFAULT_HOURS = 24

// LocalStorage key namespaces (device identity replaces the v1 voter list)
export const DEVICE_ID_KEY = 'internal-hub/deviceId'
export const DISPLAY_NAME_KEY = 'internal-hub/polls/displayName'
export const HAS_VOTED_KEY_PREFIX = 'internal-hub/polls/'
export const hasVotedKey = (pollId: string) => `${HAS_VOTED_KEY_PREFIX}${pollId}/hasVoted`
