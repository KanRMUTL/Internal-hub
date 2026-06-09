import { describe, it, expect } from 'vitest'
import {
  POLL_COLLECTION,
  POLL_VOTES_COLLECTION,
  POLL_VISIBILITIES,
  MAX_OPTIONS,
  MIN_OPTIONS,
  MAX_QUESTION_LENGTH,
} from './pollConstants'

describe('poll constants', () => {
  it('exposes the Firestore collection names', () => {
    expect(POLL_COLLECTION).toBe('polls')
    expect(POLL_VOTES_COLLECTION).toBe('votes')
  })

  it('exposes the supported visibilities', () => {
    expect(POLL_VISIBILITIES).toEqual(['transparent', 'anonymous'])
  })

  it('exposes the option count bounds', () => {
    expect(MIN_OPTIONS).toBe(2)
    expect(MAX_OPTIONS).toBe(5)
  })

  it('exposes the question length cap', () => {
    expect(MAX_QUESTION_LENGTH).toBe(140)
  })
})
