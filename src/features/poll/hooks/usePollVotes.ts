import { useMemo, useCallback } from 'react'
import { collection, query, orderBy, Query, DocumentData } from 'firebase/firestore'
import { db } from 'shared/config/firebase'
import useFirestoreCollectionWithRetry from 'shared/hooks/useFirestoreCollectionWithRetry'
import { POLL_COLLECTION, POLL_VOTES_COLLECTION } from '../config/pollConstants'
import type { PollVote } from '../model/pollTypes'

interface UsePollVotesResult {
  votes: PollVote[]
  loading: boolean
  error: Error | null
  voteCount: number
  voteCountByOption: Record<string, number>
  myVote: (voterId: string) => PollVote | undefined
  voterIds: Set<string>
}

/**
 * Subscribes to the votes subcollection of a poll. Exposes derived counts and
 * a per-voter lookup so PollDetail can show "You voted: Option B".
 */
export const usePollVotes = (pollId: string): UsePollVotesResult => {
  const q = useMemo<Query<DocumentData> | null>(
    () => (pollId ? query(collection(db, POLL_COLLECTION, pollId, POLL_VOTES_COLLECTION), orderBy('castAt', 'asc')) : null),
    [pollId]
  )
  const { data, loading, error } = useFirestoreCollectionWithRetry<PollVote>(q as Query<DocumentData>, {
    maxRetries: 3,
    retryDelay: 1000,
  })
  const votes = useMemo(() => data ?? [], [data])

  const voteCountByOption = useMemo(() => {
    const out: Record<string, number> = {}
    for (const v of votes) out[v.optionId] = (out[v.optionId] ?? 0) + 1
    return out
  }, [votes])

  const voterIds = useMemo(() => new Set(votes.map((v) => v.voterId)), [votes])

  const byVoter = useMemo(() => {
    const m = new Map<string, PollVote>()
    for (const v of votes) m.set(v.voterId, v)
    return m
  }, [votes])

  const myVote = useCallback((voterId: string) => byVoter.get(voterId), [byVoter])

  return { votes, loading, error, voteCount: votes.length, voteCountByOption, myVote, voterIds }
}
