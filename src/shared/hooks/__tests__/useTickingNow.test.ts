import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTickingNow } from '../useTickingNow'

describe('useTickingNow', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns a Date on first render', () => {
    vi.setSystemTime(new Date('2026-06-08T10:00:00.000Z'))
    const { result } = renderHook(() => useTickingNow(60_000))
    expect(result.current).toBeInstanceOf(Date)
    expect(result.current.toISOString()).toBe('2026-06-08T10:00:00.000Z')
  })

  it('updates the returned Date after the interval elapses', () => {
    vi.setSystemTime(new Date('2026-06-08T10:00:00.000Z'))
    const { result } = renderHook(() => useTickingNow(30_000))

    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(result.current.toISOString()).toBe('2026-06-08T10:00:30.000Z')

    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(result.current.toISOString()).toBe('2026-06-08T10:01:30.000Z')
  })

  it('clears the interval on unmount (no leak)', () => {
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')
    const { unmount } = renderHook(() => useTickingNow(30_000))
    unmount()
    expect(clearIntervalSpy).toHaveBeenCalled()
    clearIntervalSpy.mockRestore()
  })
})
