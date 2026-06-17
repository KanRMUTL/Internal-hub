import { doc, updateDoc } from 'firebase/firestore'
import { db } from 'shared/config/firebase'
import { POLL_COLLECTION } from '../config/pollConstants'

/**
 * Closes a poll by setting timing.endAt to the current time. The "End now"
 * affordance on the detail page calls this. pollStatus() reads
 * poll.timing.endAt (Poll schema), so the write must use the Firestore
 * dotted-path key — writing to a root-level `endAt` would leave the
 * status derivation seeing no change.
 */
export const closePoll = async (pollId: string): Promise<void> => {
  const ref = doc(db, POLL_COLLECTION, pollId)
  const now = new Date().toISOString()
  await updateDoc(ref, { 'timing.endAt': now, updatedAt: now })
}
