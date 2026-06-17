import { describe, it, expect, vi, beforeEach, Mock } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import * as services from '../services/castVote'
import { useCastVote } from './useCastVote'

vi.mock('shared/hooks/useDeviceId', () => ({
  useDeviceId: () => '11111111-2222-3333-4444-555555555555',
  deviceIdHash: () => 'dev-hash',
}))

describe('useCastVote', () => {
  const args = { pollId: 'poll-1', deviceIdHash: 'dev-hash' }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(services, 'castVote').mockResolvedValue(undefined)
  })

  it('writes the vote when the poll is open (first vote)', async () => {
    const { result } = renderHook(() =>
      useCastVote({ pollId: args.pollId, status: 'open', singleChoice: true, displayName: 'Alice', votes: [] })
    )
    await act(async () => {
      await result.current.cast(['opt-1'])
    })
    expect(services.castVote).toHaveBeenCalledWith({
      pollId: args.pollId,
      deviceIdHash: args.deviceIdHash,
      optionIds: ['opt-1'],
      displayName: 'Alice',
    })
  })

  it('allows re-vote (re-vote calls cast again; Firestore overwrites the existing doc)', async () => {
    const { result } = renderHook(() =>
      useCastVote({ pollId: args.pollId, status: 'open', singleChoice: false, displayName: 'Alice', votes: [] })
    )
    await act(async () => { await result.current.cast(['opt-1']) })
    await act(async () => { await result.current.cast(['opt-2', 'opt-3']) })
    expect(services.castVote).toHaveBeenCalledTimes(2)
    expect(services.castVote).toHaveBeenLastCalledWith(expect.objectContaining({ optionIds: ['opt-2', 'opt-3'] }))
  })

  it('refuses when the poll is scheduled', async () => {
    const { result } = renderHook(() =>
      useCastVote({ pollId: args.pollId, status: 'scheduled', singleChoice: true, displayName: null, votes: [] })
    )
    await act(async () => {
      await expect(result.current.cast(['opt-1'])).rejects.toThrow(/not open/i)
    })
    expect(services.castVote).not.toHaveBeenCalled()
  })

  it('refuses when the poll is closed', async () => {
    const { result } = renderHook(() =>
      useCastVote({ pollId: args.pollId, status: 'closed', singleChoice: true, displayName: null, votes: [] })
    )
    await act(async () => {
      await expect(result.current.cast(['opt-1'])).rejects.toThrow(/not open/i)
    })
    expect(services.castVote).not.toHaveBeenCalled()
  })

  it('refuses single-choice with 0 options', async () => {
    const { result } = renderHook(() =>
      useCastVote({ pollId: args.pollId, status: 'open', singleChoice: true, displayName: null, votes: [] })
    )
    await act(async () => {
      await expect(result.current.cast([])).rejects.toThrow(/exactly one option/i)
    })
    expect(services.castVote).not.toHaveBeenCalled()
  })

  it('refuses single-choice with 2+ options', async () => {
    const { result } = renderHook(() =>
      useCastVote({ pollId: args.pollId, status: 'open', singleChoice: true, displayName: null, votes: [] })
    )
    await act(async () => {
      await expect(result.current.cast(['opt-1', 'opt-2'])).rejects.toThrow(/exactly one option/i)
    })
    expect(services.castVote).not.toHaveBeenCalled()
  })

  it('refuses multi-choice with 0 options', async () => {
    const { result } = renderHook(() =>
      useCastVote({ pollId: args.pollId, status: 'open', singleChoice: false, displayName: null, votes: [] })
    )
    await act(async () => {
      await expect(result.current.cast([])).rejects.toThrow(/at least one option/i)
    })
    expect(services.castVote).not.toHaveBeenCalled()
  })

  it('allows multi-choice with 2+ options', async () => {
    const { result } = renderHook(() =>
      useCastVote({ pollId: args.pollId, status: 'open', singleChoice: false, displayName: null, votes: [] })
    )
    await act(async () => {
      await result.current.cast(['opt-1', 'opt-2'])
    })
    expect(services.castVote).toHaveBeenCalledWith(expect.objectContaining({ optionIds: ['opt-1', 'opt-2'] }))
  })

  it('captures and re-throws service errors', async () => {
    ;(services.castVote as Mock).mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() =>
      useCastVote({ pollId: args.pollId, status: 'open', singleChoice: true, displayName: null, votes: [] })
    )
    await act(async () => {
      await expect(result.current.cast(['opt-1'])).rejects.toThrow('offline')
    })
    expect(result.current.error?.message).toBe('offline')
  })

  it('refuses a displayName already taken by another voter', async () => {
    const otherVote = { id: 'other-hash', optionIds: ['opt-1'], displayName: 'Alice', castAt: new Date().toISOString() }
    const { result } = renderHook(() =>
      useCastVote({ pollId: args.pollId, status: 'open', singleChoice: true, displayName: 'Alice', votes: [otherVote] })
    )
    await act(async () => {
      await expect(result.current.cast(['opt-1'])).rejects.toThrow(/already used by another voter/i)
    })
    expect(services.castVote).not.toHaveBeenCalled()
  })

  it('allows same displayName as own existing vote', async () => {
    const ownVote = { id: 'dev-hash', optionIds: ['opt-1'], displayName: 'Alice', castAt: new Date().toISOString() }
    const { result } = renderHook(() =>
      useCastVote({ pollId: args.pollId, status: 'open', singleChoice: true, displayName: 'Alice', votes: [ownVote] })
    )
    await act(async () => {
      await result.current.cast(['opt-2'])
    })
    expect(services.castVote).toHaveBeenCalled()
  })
})
