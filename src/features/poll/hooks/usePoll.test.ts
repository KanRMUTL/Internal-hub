import { describe, it, expect, vi, beforeEach, Mock } from 'vitest'
import { renderHook } from '@testing-library/react'
import { doc } from 'firebase/firestore'

vi.mock('firebase/firestore', () => ({ doc: vi.fn() }))
vi.mock('shared/config/firebase', () => ({ db: {} }))
vi.mock('shared/hooks/useFirestoreDocument')

import { usePoll } from './usePoll'
import { POLL_COLLECTION } from '../config/pollConstants'
import useFirestoreDocument from 'shared/hooks/useFirestoreDocument'
import type { Poll } from '../model/pollTypes'

describe('usePoll', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(doc as Mock).mockReturnValue({ id: 'mock-doc-ref' })
    ;(useFirestoreDocument as Mock).mockReturnValue({ data: null, loading: true, error: null })
  })

  it('builds a doc reference for the given pollId', () => {
    renderHook(() => usePoll('poll-1'))
    expect(doc).toHaveBeenCalledWith({}, POLL_COLLECTION, 'poll-1')
  })

  it('delegates to useFirestoreDocument with that reference', () => {
    renderHook(() => usePoll('poll-1'))
    expect(useFirestoreDocument).toHaveBeenCalledWith({ id: 'mock-doc-ref' })
  })

  it('returns the hook output (data, loading, error)', () => {
    const poll: Poll = {
      id: 'poll-1',
      question: 'q',
      options: [],
      singleChoice: true,
      visibility: { when: 'live', showVoters: true },
      timing: {
        startMode: 'immediate',
        startAt: '',
        endMode: 'duration',
        durationDays: 0,
        durationHours: 0,
        endAt: '',
      },
      createdBy: 'a',
      createdAt: '',
      updatedAt: '',
    }
    ;(useFirestoreDocument as Mock).mockReturnValue({ data: poll, loading: false, error: null })
    const { result } = renderHook(() => usePoll('poll-1'))
    expect(result.current.poll).toBe(poll)
    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('passes null reference when pollId is empty', () => {
    renderHook(() => usePoll(''))
    expect(useFirestoreDocument).toHaveBeenCalledWith(null)
  })
})
