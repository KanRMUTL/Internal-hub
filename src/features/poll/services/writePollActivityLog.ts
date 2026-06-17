import { collection, doc, setDoc, addDoc } from 'firebase/firestore'
import { db } from 'shared/config/firebase'
import { POLL_COLLECTION, POLL_ACTIVITY_COLLECTION } from '../config/pollConstants'
import type { PollActivityType } from '../model/activityLogTypes'

interface WriteActivityLogArgs {
  pollId: string
  activityType: PollActivityType
  deviceIdHash: string
  displayName: string | null
  metadata?: Record<string, unknown>
}

export const writePollActivityLog = async ({
  pollId,
  activityType,
  deviceIdHash,
  displayName,
  metadata = {},
}: WriteActivityLogArgs): Promise<void> => {
  const logsCol = collection(db, POLL_COLLECTION, pollId, POLL_ACTIVITY_COLLECTION)

  const entry = {
    pollId,
    activityType,
    deviceIdHash,
    displayName,
    timestamp: new Date().toISOString(),
    metadata,
  }

  if (activityType === 'poll_viewed') {
    const viewRef = doc(logsCol, deviceIdHash)
    await setDoc(viewRef, { ...entry, id: viewRef.id }, { merge: true })
  } else {
    await addDoc(logsCol, { ...entry, id: '' })
  }
}
