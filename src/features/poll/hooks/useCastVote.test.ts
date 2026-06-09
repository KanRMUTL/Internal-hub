import { describe, it, expect, vi, beforeEach, Mock } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import * as services from '../services/castVote'
import { useCastVote } from './useCastVote'

describe('useCastVote', () => {
  const args = { pollId: 'poll-1', voterId: 'v1', voterName: 'Alice', optionId: 'o1' }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(services, 'castVote').mockResolvedValue(undefined)
  })

  it('writes the vote when no existing vote and status is open', async () => {
    const { result } = renderHook(() =>
      useCastVote({
        pollId: args.pollId,
        voterId: args.voterId,
        voterName: args.voterName,
        status: 'open',
        existingVoterIds: new Set(),
      })
    )
    await act(async () => {
      await result.current.cast(args.optionId)
    })
    expect(services.castVote).toHaveBeenCalledWith(args)
  })

  it('refuses when status is scheduled', async () => {
    const { result } = renderHook(() =>
      useCastVote({
        pollId: args.pollId,
        voterId: args.voterId,
        voterName: args.voterName,
        status: 'scheduled',
        existingVoterIds: new Set(),
      })
    )
    await act(async () => {
      await expect(result.current.cast(args.optionId)).rejects.toThrow(/not open/i)
    })
    expect(services.castVote).not.toHaveBeenCalled()
  })

  it('refuses when status is closed', async () => {
    const { result } = renderHook(() =>
      useCastVote({
        pollId: args.pollId,
        voterId: args.voterId,
        voterName: args.voterName,
        status: 'closed',
        existingVoterIds: new Set(),
      })
    )
    await act(async () => {
      await expect(result.current.cast(args.optionId)).rejects.toThrow(/not open/i)
    })
    expect(services.castVote).not.toHaveBeenCalled()
  })

  it('refuses when the voter has already voted', async () => {
    const { result } = renderHook(() =>
      useCastVote({
        pollId: args.pollId,
        voterId: args.voterId,
        voterName: args.voterName,
        status: 'open',
        existingVoterIds: new Set([args.voterId]),
      })
    )
    await act(async () => {
      await expect(result.current.cast(args.optionId)).rejects.toThrow(/already voted/i)
    })
    expect(services.castVote).not.toHaveBeenCalled()
  })

  it('captures and re-throws service errors', async () => {
    ;(services.castVote as Mock).mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() =>
      useCastVote({
        pollId: args.pollId,
        voterId: args.voterId,
        voterName: args.voterName,
        status: 'open',
        existingVoterIds: new Set(),
      })
    )
    await act(async () => {
      await expect(result.current.cast(args.optionId)).rejects.toThrow('offline')
    })
    expect(result.current.error?.message).toBe('offline')
  })
})
