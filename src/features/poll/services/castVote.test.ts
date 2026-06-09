import { describe, it, expect, vi, beforeEach, Mock } from 'vitest'
import { doc, setDoc, collection } from 'firebase/firestore'

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  setDoc: vi.fn(),
  collection: vi.fn(),
}))

vi.mock('shared/config/firebase', () => ({ db: {} }))

import { castVote } from './castVote'
import { POLL_COLLECTION, POLL_VOTES_COLLECTION } from '../config/pollConstants'

describe('castVote', () => {
  const args = {
    pollId: 'poll-1',
    deviceIdHash: 'dev-hash-123',
    optionIds: ['opt-1', 'opt-2'],
    displayName: 'Alice',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    ;(doc as Mock).mockReturnValue({ id: 'mock-doc-ref' })
    ;(setDoc as Mock).mockResolvedValue(undefined)
    ;(collection as Mock).mockReturnValue({ id: 'mock-col' })
  })

  it('writes a vote doc under the poll votes subcollection, keyed by deviceIdHash', async () => {
    await castVote(args)
    expect(collection).toHaveBeenCalledWith({}, POLL_COLLECTION, args.pollId, POLL_VOTES_COLLECTION)
    expect(doc).toHaveBeenCalledWith({ id: 'mock-col' }, args.deviceIdHash)
  })

  it('persists optionIds[] and displayName and a castAt timestamp', async () => {
    await castVote(args)
    const payload = (setDoc as Mock).mock.calls[0][1]
    expect(payload).toMatchObject({
      optionIds: args.optionIds,
      displayName: args.displayName,
    })
    expect(payload.castAt).toBeTypeOf('string')
  })

  it('accepts a null displayName', async () => {
    await castVote({ ...args, displayName: null })
    expect((setDoc as Mock).mock.calls[0][1].displayName).toBeNull()
  })

  it('propagates Firestore errors', async () => {
    ;(setDoc as Mock).mockRejectedValue(new Error('Network failed'))
    await expect(castVote(args)).rejects.toThrow('Network failed')
  })
})
