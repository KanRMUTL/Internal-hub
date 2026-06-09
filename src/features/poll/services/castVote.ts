import { collection, doc, setDoc } from 'firebase/firestore'
import { db } from 'shared/config/firebase'
import { POLL_COLLECTION, POLL_VOTES_COLLECTION } from '../config/pollConstants'
import type { PollVote } from '../model/pollTypes'

interface CastVoteArgs {
  pollId: string
  deviceIdHash: string
  optionIds: string[]
  displayName: string | null
}

/**
 * Writes one vote doc, keyed by deviceIdHash. Re-votes overwrite (the
 * same deviceIdHash doc id is reused, so a re-vote updates the existing
 * selection rather than creating a duplicate). This is the desired
 * behavior under the v2 device-identity model: one vote per device, but
 * the device is allowed to change their mind.
 */
export const castVote = async ({
  pollId,
  deviceIdHash,
  optionIds,
  displayName,
}: CastVoteArgs): Promise<void> => {
  const votesCol = collection(db, POLL_COLLECTION, pollId, POLL_VOTES_COLLECTION)
  const voteRef = doc(votesCol, deviceIdHash)
  const vote: Omit<PollVote, 'id'> = {
    optionIds,
    displayName,
    castAt: new Date().toISOString(),
  }
  await setDoc(voteRef, vote)
}
