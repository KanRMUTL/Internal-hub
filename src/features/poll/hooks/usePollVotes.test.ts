import { describe, it, expect, vi, beforeEach, Mock } from 'vitest'
import { renderHook } from '@testing-library/react'
import { collection, query, orderBy } from 'firebase/firestore'

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  query: vi.fn(),
  orderBy: vi.fn(),
}))
vi.mock('shared/config/firebase', () => ({ db: {} }))
vi.mock('shared/hooks/useFirestoreCollectionWithRetry')
// deviceIdHash must produce a different value from the raw deviceId — that's
// the whole point of the hash. Earlier versions of this mock collapsed them
// to the same string, which masked the bug at usePollVotes.ts:52.
vi.mock('shared/hooks/useDeviceId', () => ({
  useDeviceId: () => 'raw-device-uuid-abc-1234',
  deviceIdHash: () => 'hashed-device-xyz-9876',
}))

import { usePollVotes } from './usePollVotes'
import { POLL_COLLECTION, POLL_VOTES_COLLECTION } from '../config/pollConstants'
import useFirestoreCollectionWithRetry from 'shared/hooks/useFirestoreCollectionWithRetry'
import type { PollVote } from '../model/pollTypes'

describe('usePollVotes', () => {
  const voteA: PollVote = { id: 'hashed-device-xyz-9876', optionIds: ['o1'], displayName: 'Alice', castAt: '2026-06-09T10:00:00.000Z' }
  const voteB: PollVote = { id: 'd2', optionIds: ['o2'], displayName: 'Bob', castAt: '2026-06-09T10:01:00.000Z' }
  const voteC: PollVote = { id: 'd3', optionIds: ['o1', 'o2'], displayName: null, castAt: '2026-06-09T10:02:00.000Z' }

  beforeEach(() => {
    vi.clearAllMocks()
    ;(collection as Mock).mockReturnValue({ id: 'mock-col' })
    ;(query as Mock).mockReturnValue({ id: 'mock-query' })
    ;(orderBy as Mock).mockReturnValue('mock-orderBy')
    ;(useFirestoreCollectionWithRetry as Mock).mockReturnValue({ data: [], loading: false, error: null, retry: vi.fn(), retryCount: 0 })
  })

  it('builds a query on the votes subcollection ordered by castAt asc', () => {
    renderHook(() => usePollVotes('poll-1'))
    expect(collection).toHaveBeenCalledWith({}, POLL_COLLECTION, 'poll-1', POLL_VOTES_COLLECTION)
    expect(orderBy).toHaveBeenCalledWith('castAt', 'asc')
  })

  it('skips the subscription when pollId is empty', () => {
    renderHook(() => usePollVotes(''))
    expect(useFirestoreCollectionWithRetry).toHaveBeenCalledWith(null, expect.any(Object))
  })

  it('returns the raw vote list', () => {
    ;(useFirestoreCollectionWithRetry as Mock).mockReturnValue({ data: [voteA, voteB], loading: false, error: null, retry: vi.fn(), retryCount: 0 })
    const { result } = renderHook(() => usePollVotes('poll-1'))
    expect(result.current.votes).toEqual([voteA, voteB])
  })

  it('aggregates voteCountByOption across all optionIds in each vote', () => {
    ;(useFirestoreCollectionWithRetry as Mock).mockReturnValue({ data: [voteA, voteB, voteC], loading: false, error: null, retry: vi.fn(), retryCount: 0 })
    const { result } = renderHook(() => usePollVotes('poll-1'))
    expect(result.current.voteCount).toBe(3)
    expect(result.current.voteCountByOption).toEqual({ o1: 2, o2: 2 })
  })

  it('resolves myVote to the vote for the current device (no-arg)', () => {
    ;(useFirestoreCollectionWithRetry as Mock).mockReturnValue({ data: [voteA, voteB, voteC], loading: false, error: null, retry: vi.fn(), retryCount: 0 })
    const { result } = renderHook(() => usePollVotes('poll-1'))
    expect(result.current.myVote?.optionIds).toEqual(['o1'])
    expect(result.current.hasVoted).toBe(true)
  })

  it('reports hasVoted=false when the current device has not voted', () => {
    ;(useFirestoreCollectionWithRetry as Mock).mockReturnValue({ data: [voteB, voteC], loading: false, error: null, retry: vi.fn(), retryCount: 0 })
    const { result } = renderHook(() => usePollVotes('poll-1'))
    expect(result.current.myVote).toBeUndefined()
    expect(result.current.hasVoted).toBe(false)
  })
})
