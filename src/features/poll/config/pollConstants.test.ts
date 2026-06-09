import { describe, it, expect } from 'vitest'
import {
  POLL_COLLECTION,
  POLL_VOTES_COLLECTION,
  POLL_VISIBILITIES,
  MAX_OPTIONS,
  MIN_OPTIONS,
  MAX_QUESTION_LENGTH,
  DEVICE_ID_KEY,
  DISPLAY_NAME_KEY,
  HAS_VOTED_KEY_PREFIX,
  hasVotedKey,
} from './pollConstants'

describe('poll constants', () => {
  it('exposes the Firestore collection names', () => {
    expect(POLL_COLLECTION).toBe('polls')
    expect(POLL_VOTES_COLLECTION).toBe('votes')
  })

  it('exposes the four supported visibilities', () => {
    expect(POLL_VISIBILITIES).toEqual(['live', 'after-vote', 'hidden', 'after-close'])
  })

  it('exposes the option count bounds', () => {
    expect(MIN_OPTIONS).toBe(2)
    expect(MAX_OPTIONS).toBe(5)
  })

  it('exposes the question length cap', () => {
    expect(MAX_QUESTION_LENGTH).toBe(140)
  })

  it('exposes the localStorage keys for the new device-identity model', () => {
    expect(DEVICE_ID_KEY).toBe('internal-hub/deviceId')
    expect(DISPLAY_NAME_KEY).toBe('internal-hub/polls/displayName')
    expect(HAS_VOTED_KEY_PREFIX).toBe('internal-hub/polls/')
  })

  it('builds the per-poll hasVoted key', () => {
    expect(hasVotedKey('p1')).toBe('internal-hub/polls/p1/hasVoted')
  })
})
