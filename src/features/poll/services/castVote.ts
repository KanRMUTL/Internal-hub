import { collection, doc, setDoc } from 'firebase/firestore'
import { db } from 'shared/config/firebase'
import { POLL_COLLECTION, POLL_VOTES_COLLECTION } from '../config/pollConstants'
import type { PollVote } from '../model/pollTypes'

interface CastVoteArgs {
  pollId: string
  voterId: string
  voterName: string
  optionId: string
}

/**
 * Writes one vote doc, keyed by voterId (so re-submission overwrites; the
 * guard against "one voter can vote twice" is enforced by the caller
 * checking for an existing vote before writing). The votes subcollection
 * avoids the concurrent-write race that an embedded map on the poll doc
 * would have.
 */
export const castVote = async ({ pollId, voterId, voterName, optionId }: CastVoteArgs): Promise<void> => {
  const votesCol = collection(db, POLL_COLLECTION, pollId, POLL_VOTES_COLLECTION)
  const voteRef = doc(votesCol, voterId)
  const vote: Omit<PollVote, 'id'> = {
    voterId,
    voterName,
    optionId,
    castAt: new Date().toISOString(),
  }
  await setDoc(voteRef, vote)
}
