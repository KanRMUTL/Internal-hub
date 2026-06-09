import { useState, useCallback, useEffect, useMemo } from 'react'
import type { PollVoter } from '../model/pollTypes'

const storageKey = (pollId: string) => `internal-hub/polls/${pollId}/activeVoter`

interface UseActiveVoterArgs {
  pollId: string
  voters: PollVoter[]
}

interface UseActiveVoterResult {
  activeVoterId: string | null
  setActiveVoter: (voterId: string | null) => void
}

/**
 * localStorage-backed "voting as" selector, scoped per pollId. The device
 * becomes one of the voters; a different device can be a different voter on
 * the same poll. If the persisted voter is no longer in the voters list
 * (defensive — voter lists are immutable in MVP, but the hook handles it),
 * the active id is cleared.
 */
export const useActiveVoter = ({ pollId, voters }: UseActiveVoterArgs): UseActiveVoterResult => {
  const key = useMemo(() => storageKey(pollId), [pollId])
  const validIds = useMemo(() => new Set(voters.map((v) => v.id)), [voters])

  const [activeVoterId, setActiveVoterIdState] = useState<string | null>(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored && validIds.has(stored) ? stored : null
    } catch {
      return null
    }
  })

  // If the voters list changes (e.g. poll data refetches) and the persisted
  // id is no longer valid, clear it. This is the defensive path; in MVP the
  // list is immutable post-creation so this branch shouldn't fire.
  useEffect(() => {
    if (activeVoterId && !validIds.has(activeVoterId)) {
      setActiveVoterIdState(null)
      try { localStorage.removeItem(key) } catch { /* private mode — ignore */ }
    }
  }, [activeVoterId, validIds, key])

  const setActiveVoter = useCallback(
    (voterId: string | null) => {
      setActiveVoterIdState(voterId)
      try {
        if (voterId) localStorage.setItem(key, voterId)
        else localStorage.removeItem(key)
      } catch { /* private mode — ignore */ }
    },
    [key]
  )

  return { activeVoterId, setActiveVoter }
}

/**
 * Companion key for the "last creator" name on this device. Used by the
 * close-poll affordance to honor-system-gate the End-now button.
 */
export const LAST_CREATOR_KEY = 'internal-hub/polls/lastCreator'
