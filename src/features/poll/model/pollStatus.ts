import type { Poll, PollStatus } from './pollTypes'

interface PollWindow {
  timing: Pick<Poll['timing'], 'startAt' | 'endAt'>
}

/**
 * Pure derivation of a poll's status from its time window.
 * Boundary rules: open at the instant of startAt, closed at the instant of endAt.
 * Throws on a malformed window (startAt >= endAt) — that's a form-validation
 * concern, but the helper makes the invariant explicit.
 */
export const pollStatus = (poll: PollWindow, now: Date): PollStatus => {
  const start = new Date(poll.timing.startAt).getTime()
  const end = new Date(poll.timing.endAt).getTime()
  const t = now.getTime()
  if (start >= end) {
    throw new Error(`Invalid poll window: startAt (${poll.timing.startAt}) must be < endAt (${poll.timing.endAt})`)
  }
  if (t < start) return 'scheduled'
  if (t >= end) return 'closed'
  return 'open'
}
