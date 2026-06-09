import { describe, it, expect, vi, beforeEach, Mock } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import * as services from '../services/closePoll'
import { useClosePoll } from './useClosePoll'

describe('useClosePoll', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(services, 'closePoll').mockResolvedValue(undefined)
  })

  it('writes endAt=now when the active creator matches poll.createdBy', async () => {
    const { result } = renderHook(() => useClosePoll({ pollId: 'p1', createdBy: 'Alice', activeCreator: 'Alice' }))
    await act(async () => { await result.current.close() })
    expect(services.closePoll).toHaveBeenCalledWith('p1')
  })

  it('refuses when the active creator does not match', async () => {
    const { result } = renderHook(() => useClosePoll({ pollId: 'p1', createdBy: 'Alice', activeCreator: 'Bob' }))
    await act(async () => {
      await expect(result.current.close()).rejects.toThrow(/not the creator/i)
    })
    expect(services.closePoll).not.toHaveBeenCalled()
  })

  it('captures and re-throws service errors', async () => {
    ;(services.closePoll as Mock).mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() => useClosePoll({ pollId: 'p1', createdBy: 'Alice', activeCreator: 'Alice' }))
    await act(async () => {
      await expect(result.current.close()).rejects.toThrow('offline')
    })
    expect(result.current.error?.message).toBe('offline')
  })
})
