import type { PollVisibility } from '../model/pollTypes'

export const POLL_COLLECTION = 'polls'
export const POLL_VOTES_COLLECTION = 'votes'

export const POLL_VISIBILITIES: readonly PollVisibility[] = ['transparent', 'anonymous'] as const

export const MIN_OPTIONS = 2
export const MAX_OPTIONS = 5

export const MAX_QUESTION_LENGTH = 140

export const POLL_DURATION_DEFAULT_HOURS = 1
