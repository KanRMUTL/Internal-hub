import { describe, it, expect, vi, beforeEach, Mock } from 'vitest'
import { doc, updateDoc } from 'firebase/firestore'

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  updateDoc: vi.fn(),
}))

vi.mock('shared/config/firebase', () => ({ db: {} }))

import { closePoll } from './closePoll'
import { POLL_COLLECTION } from '../config/pollConstants'

describe('closePoll', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(doc as Mock).mockReturnValue({ id: 'mock-doc-ref' })
    ;(updateDoc as Mock).mockResolvedValue(undefined)
  })

  it('updates the poll doc endAt to now and bumps updatedAt', async () => {
    const before = Date.now()
    await closePoll('poll-1')
    const after = Date.now()
    expect(doc).toHaveBeenCalledWith({}, POLL_COLLECTION, 'poll-1')
    const updates = (updateDoc as Mock).mock.calls[0][1]
    // The Poll schema stores endAt at timing.endAt (not the doc root). The
    // closePoll write must use the Firestore dotted-path key so the status
    // derivation (pollStatus.ts) sees the change. Earlier versions wrote to
    // the root-level `endAt`, which left the poll stuck in 'open' even
    // though the write returned 200.
    expect(updates).toHaveProperty('timing.endAt')
    expect(updates).not.toHaveProperty('endAt')
    const endAtMs = new Date(updates['timing.endAt']).getTime()
    expect(endAtMs).toBeGreaterThanOrEqual(before)
    expect(endAtMs).toBeLessThanOrEqual(after)
    expect(new Date(updates.updatedAt).getTime()).toBe(endAtMs)
  })

  it('propagates Firestore errors', async () => {
    ;(updateDoc as Mock).mockRejectedValue(new Error('Permission denied'))
    await expect(closePoll('poll-1')).rejects.toThrow('Permission denied')
  })
})
