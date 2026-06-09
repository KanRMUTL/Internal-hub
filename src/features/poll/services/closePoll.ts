import { doc, updateDoc } from 'firebase/firestore'
import { db } from 'shared/config/firebase'
import { POLL_COLLECTION } from '../config/pollConstants'

/**
 * Closes a poll by setting endAt to the current time. The "End now" affordance
 * on the detail page calls this. pollStatus() reads endAt naturally, so this
 * is the only write needed.
 */
export const closePoll = async (pollId: string): Promise<void> => {
  const ref = doc(db, POLL_COLLECTION, pollId)
  const now = new Date().toISOString()
  await updateDoc(ref, { endAt: now, updatedAt: now })
}
