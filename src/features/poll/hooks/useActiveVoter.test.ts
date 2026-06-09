import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useActiveVoter } from './useActiveVoter'
import type { PollVoter } from '../model/pollTypes'

const voters: PollVoter[] = [
  { id: 'v1', name: 'Alice', color: 'hsl(0 50% 80%)' },
  { id: 'v2', name: 'Bob', color: 'hsl(120 50% 80%)' },
  { id: 'v3', name: 'Cara', color: 'hsl(240 50% 80%)' },
]

describe('useActiveVoter', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns null when nothing is persisted', () => {
    const { result } = renderHook(() => useActiveVoter({ pollId: 'p1', voters }))
    expect(result.current.activeVoterId).toBeNull()
  })

  it('persists the active voter to localStorage on change', () => {
    const { result } = renderHook(() => useActiveVoter({ pollId: 'p1', voters }))
    act(() => result.current.setActiveVoter('v2'))
    expect(result.current.activeVoterId).toBe('v2')
    expect(localStorage.getItem('internal-hub/polls/p1/activeVoter')).toBe('v2')
  })

  it('reads the persisted voter on remount', () => {
    localStorage.setItem('internal-hub/polls/p1/activeVoter', 'v2')
    const { result } = renderHook(() => useActiveVoter({ pollId: 'p1', voters }))
    expect(result.current.activeVoterId).toBe('v2')
  })

  it('scopes the key per pollId', () => {
    const { result: a } = renderHook(() => useActiveVoter({ pollId: 'p1', voters }))
    act(() => a.current.setActiveVoter('v1'))
    const { result: b } = renderHook(() => useActiveVoter({ pollId: 'p2', voters }))
    expect(b.current.activeVoterId).toBeNull()
  })

  it('clears the persisted id when the voter is no longer in the voters list', () => {
    localStorage.setItem('internal-hub/polls/p1/activeVoter', 'gone')
    const { result } = renderHook(() => useActiveVoter({ pollId: 'p1', voters }))
    expect(result.current.activeVoterId).toBeNull()
  })

  it('falls back gracefully when localStorage throws (private mode)', () => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = () => { throw new Error('QuotaExceededError') }
    try {
      const { result } = renderHook(() => useActiveVoter({ pollId: 'p1', voters }))
      act(() => result.current.setActiveVoter('v1')) // should not throw
      expect(result.current.activeVoterId).toBe('v1')
    } finally {
      Storage.prototype.setItem = original
    }
  })
})
