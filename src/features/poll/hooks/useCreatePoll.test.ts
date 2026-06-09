import { describe, it, expect, vi, beforeEach, Mock } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import * as services from '../services/createPoll'
import { useCreatePoll } from './useCreatePoll'
import type { CreatePollInput } from '../model/pollTypes'

describe('useCreatePoll', () => {
  const input: CreatePollInput = {
    question: 'q',
    options: [{ id: 'o1', label: 'A' }, { id: 'o2', label: 'B' }],
    singleChoice: true,
    visibility: { when: 'live', showVoters: true },
    timing: {
      startMode: 'immediate',
      startAt: '2026-06-09T10:00:00.000Z',
      endMode: 'duration',
      durationDays: 1,
      durationHours: 0,
      endAt: '2026-06-10T10:00:00.000Z',
    },
    createdBy: 'Alice',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(services, 'createPoll').mockResolvedValue('new-id')
  })

  it('exposes a createPoll function that calls the service', async () => {
    const { result } = renderHook(() => useCreatePoll())
    let id: string | undefined
    await act(async () => {
      id = await result.current.createPoll(input)
    })
    expect(services.createPoll).toHaveBeenCalledWith(input)
    expect(id).toBe('new-id')
  })

  it('tracks isCreating true while the promise is in flight', async () => {
    let resolveFn: (v: string) => void = () => {}
    ;(services.createPoll as Mock).mockImplementation(() => new Promise((r) => { resolveFn = r }))
    const { result } = renderHook(() => useCreatePoll())
    let pending: Promise<string> | undefined
    act(() => { pending = result.current.createPoll(input) })
    expect(result.current.isCreating).toBe(true)
    await act(async () => { resolveFn('new-id'); await pending })
    expect(result.current.isCreating).toBe(false)
  })

  it('captures the error if the service throws and re-throws', async () => {
    ;(services.createPoll as Mock).mockRejectedValue(new Error('boom'))
    const { result } = renderHook(() => useCreatePoll())
    await act(async () => {
      await expect(result.current.createPoll(input)).rejects.toThrow('boom')
    })
    expect(result.current.error?.message).toBe('boom')
  })
})
