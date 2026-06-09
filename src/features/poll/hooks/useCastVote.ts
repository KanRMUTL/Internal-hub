import { useState, useCallback } from 'react'
import { castVote as castVoteService } from '../services/castVote'
import type { PollStatus } from '../model/pollTypes'

interface UseCastVoteArgs {
  pollId: string
  status: PollStatus
  existingVoterIds: Set<string>
  voterId: string
  voterName: string
}

interface UseCastVoteResult {
  cast: (optionId: string) => Promise<void>
  isCasting: boolean
  error: Error | null
}

/**
 * Casts a single vote. Refuses to write when:
 *  - the poll is not currently 'open' (closed or scheduled)
 *  - the active voter has already cast a vote in this poll
 *
 * The caller (PollDetail) is responsible for passing the right `existingVoterIds`
 * — it pulls the current voter id from the votes subcollection via usePollVotes.
 */
export const useCastVote = ({
  pollId,
  status,
  existingVoterIds,
  voterId,
  voterName,
}: UseCastVoteArgs): UseCastVoteResult => {
  const [isCasting, setIsCasting] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const cast = useCallback(
    async (optionId: string) => {
      if (status !== 'open') {
        throw new Error(`Poll is ${status} and not open for voting`)
      }
      if (existingVoterIds.has(voterId)) {
        throw new Error('You have already voted in this poll')
      }
      setIsCasting(true)
      setError(null)
      try {
        await castVoteService({ pollId, voterId, voterName, optionId })
      } catch (e) {
        const err = e instanceof Error ? e : new Error(String(e))
        setError(err)
        throw err
      } finally {
        setIsCasting(false)
      }
    },
    [pollId, status, existingVoterIds, voterId, voterName]
  )

  return { cast, isCasting, error }
}
