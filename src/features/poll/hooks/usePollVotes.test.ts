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

import { usePollVotes } from './usePollVotes'
import { POLL_COLLECTION, POLL_VOTES_COLLECTION } from '../config/pollConstants'
import useFirestoreCollectionWithRetry from 'shared/hooks/useFirestoreCollectionWithRetry'
import type { PollVote } from '../model/pollTypes'

describe('usePollVotes', () => {
  const voteA: PollVote = { id: 'v1', voterId: 'v1', voterName: 'Alice', optionId: 'o1', castAt: '2026-06-08T10:00:00.000Z' }
  const voteB: PollVote = { id: 'v2', voterId: 'v2', voterName: 'Bob', optionId: 'o2', castAt: '2026-06-08T10:01:00.000Z' }
  const voteC: PollVote = { id: 'v3', voterId: 'v3', voterName: 'Cara', optionId: 'o1', castAt: '2026-06-08T10:02:00.000Z' }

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

  it('exposes voteCount, voteCountByOption, and myVote(voterId)', () => {
    ;(useFirestoreCollectionWithRetry as Mock).mockReturnValue({ data: [voteA, voteB, voteC], loading: false, error: null, retry: vi.fn(), retryCount: 0 })
    const { result } = renderHook(() => usePollVotes('poll-1'))
    expect(result.current.voteCount).toBe(3)
    expect(result.current.voteCountByOption).toEqual({ o1: 2, o2: 1 })
    expect(result.current.myVote('v2')?.optionId).toBe('o2')
    expect(result.current.myVote('nope')).toBeUndefined()
  })
})
