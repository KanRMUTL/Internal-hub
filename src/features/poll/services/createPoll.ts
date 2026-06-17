import { collection, addDoc } from 'firebase/firestore'
import { db } from 'shared/config/firebase'
import { POLL_COLLECTION } from '../config/pollConstants'
import { writePollActivityLog } from './writePollActivityLog'
import type { CreatePollInput, Poll } from '../model/pollTypes'

const simpleHash = (s: string): string => {
  let hash = 0
  for (let i = 0; i < s.length; i++) {
    const char = s.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash
  }
  return Math.abs(hash).toString(36)
}

/**
 * Writes a new poll document. Generates createdAt/updatedAt timestamps
 * (ISO strings) and returns the new id. Caller navigates to the detail
 * page using the returned id.
 */
export const createPoll = async (input: CreatePollInput): Promise<string> => {
  const col = collection(db, POLL_COLLECTION)
  const now = new Date().toISOString()
  const doc: Omit<Poll, 'id'> = {
    ...input,
    createdAt: now,
    updatedAt: now,
  }
  const ref = await addDoc(col, doc)
  await writePollActivityLog({
    pollId: ref.id,
    activityType: 'poll_created',
    deviceIdHash: simpleHash(input.createdBy ?? 'anonymous'),
    displayName: input.createdBy ?? null,
    metadata: { question: input.question },
  }).catch(() => {})
  return ref.id
}
