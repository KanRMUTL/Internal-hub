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

import { usePollList } from './usePollList'
import { POLL_COLLECTION } from '../config/pollConstants'
import useFirestoreCollectionWithRetry from 'shared/hooks/useFirestoreCollectionWithRetry'
import type { Poll } from '../model/pollTypes'

describe('usePollList', () => {
  const pollA: Poll = mk('a', { startAt: '2026-06-08T10:00:00.000Z', endAt: '2026-06-08T11:00:00.000Z' })
  const pollB: Poll = mk('b', { startAt: '2026-06-08T09:30:00.000Z', endAt: '2026-06-08T12:00:00.000Z' })
  const pollC: Poll = mk('c', { startAt: '2026-06-08T09:00:00.000Z', endAt: '2026-06-08T09:30:00.000Z' }) // closed
  const pollD: Poll = mk('d', { startAt: '2026-06-09T10:00:00.000Z', endAt: '2026-06-09T11:00:00.000Z' }) // scheduled

  beforeEach(() => {
    vi.clearAllMocks()
    ;(collection as Mock).mockReturnValue({ id: 'mock-col' })
    ;(query as Mock).mockReturnValue({ id: 'mock-query' })
    ;(orderBy as Mock).mockReturnValue('mock-orderBy')
    ;(useFirestoreCollectionWithRetry as Mock).mockReturnValue({
      data: [],
      loading: true,
      error: null,
      retry: vi.fn(),
      retryCount: 0,
    })
  })

  it('builds a query on the polls collection ordered by createdAt desc', () => {
    renderHook(() => usePollList())
    expect(collection).toHaveBeenCalledWith({}, POLL_COLLECTION)
    expect(orderBy).toHaveBeenCalledWith('createdAt', 'desc')
    expect(query).toHaveBeenCalled()
  })

  it('returns the raw list from useFirestoreCollectionWithRetry', () => {
    ;(useFirestoreCollectionWithRetry as Mock).mockReturnValue({
      data: [pollA, pollB],
      loading: false,
      error: null,
      retry: vi.fn(),
      retryCount: 0,
    })
    const { result } = renderHook(() => usePollList())
    expect(result.current.polls).toEqual([pollA, pollB])
    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('partitions polls into open / scheduled / closed by status at a given now', () => {
    const now = new Date('2026-06-08T10:30:00.000Z')
    ;(useFirestoreCollectionWithRetry as Mock).mockReturnValue({
      data: [pollA, pollB, pollC, pollD],
      loading: false,
      error: null,
      retry: vi.fn(),
      retryCount: 0,
    })
    const { result } = renderHook(() => usePollList())
    const partitioned = result.current.partition(now)
    expect(partitioned.open.map((p) => p.id).sort()).toEqual(['a', 'b'])
    expect(partitioned.scheduled.map((p) => p.id)).toEqual(['d'])
    expect(partitioned.closed.map((p) => p.id)).toEqual(['c'])
  })

  it('partition throws on a malformed poll but reports the error', () => {
    const broken: Poll = { ...pollA, timing: { ...pollA.timing, startAt: pollA.timing.endAt } }
    ;(useFirestoreCollectionWithRetry as Mock).mockReturnValue({
      data: [broken],
      loading: false,
      error: null,
      retry: vi.fn(),
      retryCount: 0,
    })
    const { result } = renderHook(() => usePollList())
    expect(() => result.current.partition(new Date('2026-06-08T10:30:00.000Z'))).toThrow()
  })

  function mk(id: string, over: Pick<Poll['timing'], 'startAt' | 'endAt'>): Poll {
    return {
      id,
      question: 'q',
      options: [],
      singleChoice: true,
      visibility: { when: 'live', showVoters: true },
      timing: {
        startMode: 'immediate',
        endMode: 'duration',
        durationDays: 0,
        durationHours: 0,
        ...over,
      },
      createdBy: 'alice',
      createdAt: `2026-06-08T0${id.charCodeAt(0) - 96}:00:00.000Z`,
      updatedAt: `2026-06-08T0${id.charCodeAt(0) - 96}:00:00.000Z`,
    }
  }
})
