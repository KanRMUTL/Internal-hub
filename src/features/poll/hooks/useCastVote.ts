import { useState, useCallback } from 'react'
import { castVote as castVoteService } from '../services/castVote'
import { useDeviceId, deviceIdHash } from 'shared/hooks'
import type { PollStatus } from '../model/pollTypes'

interface UseCastVoteArgs {
  pollId: string
  status: PollStatus
  singleChoice: boolean
  displayName: string | null
}

interface UseCastVoteResult {
  cast: (optionIds: string[]) => Promise<void>
  isCasting: boolean
  error: Error | null
}

/**
 * Casts a vote. Refuses to write when:
 *  - the poll is not currently 'open' (closed or scheduled)
 *  - the optionIds array doesn't match the poll's choice mode:
 *      single → exactly 1; multi → 1+
 *
 * Re-vote is allowed (no `hasVoted` guard): the Firestore doc id matches
 * the deviceIdHash, so the write overwrites the existing vote. The
 * PollDetail UI surfaces the "Change vote" affordance.
 */
export const useCastVote = ({
  pollId,
  status,
  singleChoice,
  displayName,
}: UseCastVoteArgs): UseCastVoteResult => {
  const deviceId = useDeviceId()
  const hash = deviceIdHash(deviceId)

  const [isCasting, setIsCasting] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const cast = useCallback(
    async (optionIds: string[]) => {
      if (status !== 'open') {
        throw new Error(`Poll is ${status} and not open for voting`)
      }
      if (singleChoice && optionIds.length !== 1) {
        throw new Error('Single-choice polls require exactly one option to be selected')
      }
      if (!singleChoice && optionIds.length === 0) {
        throw new Error('Multi-choice polls require at least one option to be selected')
      }
      setIsCasting(true)
      setError(null)
      try {
        await castVoteService({ pollId, deviceIdHash: hash, optionIds, displayName })
      } catch (e) {
        const err = e instanceof Error ? e : new Error(String(e))
        setError(err)
        throw err
      } finally {
        setIsCasting(false)
      }
    },
    [pollId, status, singleChoice, displayName, hash]
  )

  return { cast, isCasting, error }
}
