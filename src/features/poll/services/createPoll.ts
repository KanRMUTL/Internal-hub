import { collection, addDoc } from 'firebase/firestore'
import { db } from 'shared/config/firebase'
import { POLL_COLLECTION } from '../config/pollConstants'
import type { CreatePollInput, Poll } from '../model/pollTypes'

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
  return ref.id
}
