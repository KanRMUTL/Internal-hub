import type { Poll, PollStatus } from './pollTypes'

/**
 * Pure derivation of a poll's status from its time window.
 * Boundary rules: open at the instant of startAt, closed at the instant of endAt.
 * Throws on a malformed window (startAt >= endAt) — that's a form-validation
 * concern, but the helper makes the invariant explicit.
 */
export const pollStatus = (poll: Pick<Poll, 'startAt' | 'endAt'>, now: Date): PollStatus => {
  const start = new Date(poll.startAt).getTime()
  const end = new Date(poll.endAt).getTime()
  const t = now.getTime()
  if (start >= end) {
    throw new Error(`Invalid poll window: startAt (${poll.startAt}) must be < endAt (${poll.endAt})`)
  }
  if (t < start) return 'scheduled'
  if (t >= end) return 'closed'
  return 'open'
}
