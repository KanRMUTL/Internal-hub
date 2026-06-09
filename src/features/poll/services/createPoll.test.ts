import { describe, it, expect, vi, beforeEach, Mock } from 'vitest'
import { collection, addDoc } from 'firebase/firestore'

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  addDoc: vi.fn(),
}))

vi.mock('shared/config/firebase', () => ({ db: {} }))

import { createPoll } from './createPoll'
import { POLL_COLLECTION } from '../config/pollConstants'
import type { CreatePollInput } from '../model/pollTypes'

describe('createPoll', () => {
  const input: CreatePollInput = {
    question: 'Which design wins?',
    options: [
      { id: 'opt-1', label: 'A' },
      { id: 'opt-2', label: 'B' },
    ],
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
    ;(addDoc as Mock).mockResolvedValue({ id: 'new-poll-id' })
    ;(collection as Mock).mockReturnValue({ id: 'mock-col' })
  })

  it('writes a poll doc to the polls collection', async () => {
    await createPoll(input)
    expect(collection).toHaveBeenCalledWith({}, POLL_COLLECTION)
    expect(addDoc).toHaveBeenCalledTimes(1)
  })

  it('persists the full v2 input shape plus createdAt/updatedAt', async () => {
    await createPoll(input)
    const doc = (addDoc as Mock).mock.calls[0][1]
    expect(doc).toMatchObject({
      question: input.question,
      options: input.options,
      singleChoice: true,
      visibility: input.visibility,
      timing: input.timing,
      createdBy: input.createdBy,
    })
    expect(doc.createdAt).toBeTypeOf('string')
    expect(doc.updatedAt).toBeTypeOf('string')
  })

  it('returns the new poll id from addDoc', async () => {
    const id = await createPoll(input)
    expect(id).toBe('new-poll-id')
  })

  it('propagates Firestore errors', async () => {
    ;(addDoc as Mock).mockRejectedValue(new Error('Permission denied'))
    await expect(createPoll(input)).rejects.toThrow('Permission denied')
  })
})
