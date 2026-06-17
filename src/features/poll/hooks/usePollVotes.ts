import { useMemo } from 'react'
import { collection, query, orderBy, Query, DocumentData } from 'firebase/firestore'
import { db } from 'shared/config/firebase'
import useFirestoreCollectionWithRetry from 'shared/hooks/useFirestoreCollectionWithRetry'
import { useDeviceId, deviceIdHash } from 'shared/hooks'
import { POLL_COLLECTION, POLL_VOTES_COLLECTION } from '../config/pollConstants'
import type { PollVote } from '../model/pollTypes'

interface UsePollVotesResult {
  votes: PollVote[]
  loading: boolean
  error: Error | null
  voteCount: number
  voteCountByOption: Record<string, number>
  myVote: PollVote | undefined
  hasVoted: boolean
  deviceHashes: Set<string>
}

/**
 * Subscribes to the votes subcollection of a poll. The current device's
 * vote is resolved internally from `useDeviceId` — callers no longer
 * pass a voterId. `hasVoted` is `myVote !== undefined`.
 */
export const usePollVotes = (pollId: string): UsePollVotesResult => {
  const deviceId = useDeviceId()

  const q = useMemo<Query<DocumentData> | null>(
    () => (pollId ? query(collection(db, POLL_COLLECTION, pollId, POLL_VOTES_COLLECTION), orderBy('castAt', 'asc')) : null),
    [pollId]
  )
  const { data, loading, error } = useFirestoreCollectionWithRetry<PollVote>(q, {
    maxRetries: 3,
    retryDelay: 1000,
  })
  const votes = useMemo(() => data ?? [], [data])

  const voteCountByOption = useMemo(() => {
    const out: Record<string, number> = {}
    for (const v of votes) for (const oid of v.optionIds) out[oid] = (out[oid] ?? 0) + 1
    return out
  }, [votes])

  const deviceHashes = useMemo(() => new Set(votes.map((v) => v.id)), [votes])

  const byId = useMemo(() => {
    const m = new Map<string, PollVote>()
    for (const v of votes) m.set(v.id, v)
    return m
  }, [votes])

  // Vote docs are keyed by the hashed device id (see castVote.ts and
  // useDeviceId.ts), not the raw UUID. Looking up by the raw id would
  // always return undefined, breaking hasVoted / "You voted" / re-vote
  // signals across the detail page.
  const myVote = byId.get(deviceIdHash(deviceId))
  const hasVoted = myVote !== undefined

  return { votes, loading, error, voteCount: votes.length, voteCountByOption, myVote, hasVoted, deviceHashes }
}
