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
    voterId: 'voter-1',
    voterName: 'Alice',
    optionId: 'opt-2',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    ;(doc as Mock).mockReturnValue({ id: 'mock-doc-ref' })
    ;(setDoc as Mock).mockResolvedValue(undefined)
    ;(collection as Mock).mockReturnValue({ id: 'mock-col' })
  })

  it('writes a vote doc under the poll votes subcollection, keyed by voterId', async () => {
    await castVote(args)
    expect(collection).toHaveBeenCalledWith({}, POLL_COLLECTION, args.pollId, POLL_VOTES_COLLECTION)
    expect(doc).toHaveBeenCalledWith(expect.anything(), POLL_VOTES_COLLECTION, args.voterId)
  })

  it('persists voterId, voterName, optionId, and a castAt timestamp', async () => {
    await castVote(args)
    const call = (setDoc as Mock).mock.calls[0]
    expect(call[0]).toBeDefined() // the doc ref
    expect(call[1]).toMatchObject({
      voterId: args.voterId,
      voterName: args.voterName,
      optionId: args.optionId,
    })
    expect(call[1].castAt).toBeTypeOf('string')
  })

  it('propagates Firestore errors', async () => {
    ;(setDoc as Mock).mockRejectedValue(new Error('Network failed'))
    await expect(castVote(args)).rejects.toThrow('Network failed')
  })
})
