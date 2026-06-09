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
    voters: [
      { id: 'v-1', name: 'Alice', color: 'hsl(120 50% 80%)' },
      { id: 'v-2', name: 'Bob', color: 'hsl(240 50% 80%)' },
    ],
    startAt: '2026-06-08T10:00:00.000Z',
    endAt: '2026-06-08T11:00:00.000Z',
    visibility: 'transparent',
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

  it('persists the full input shape plus createdAt/updatedAt', async () => {
    await createPoll(input)
    const call = (addDoc as Mock).mock.calls[0]
    const doc = call[1]
    expect(doc).toMatchObject({
      question: input.question,
      options: input.options,
      voters: input.voters,
      startAt: input.startAt,
      endAt: input.endAt,
      visibility: input.visibility,
      createdBy: input.createdBy,
    })
    expect(doc.createdAt).toBeTypeOf('string')
    expect(doc.updatedAt).toBeTypeOf('string')
    expect(doc.createdAt).toBe(doc.updatedAt)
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
