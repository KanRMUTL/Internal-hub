import { useState, useCallback } from 'react'
import { closePoll as closePollService } from '../services/closePoll'

interface UseClosePollArgs {
  pollId: string
  createdBy: string
  activeCreator: string  // localStorage-backed "last creator" name
}

interface UseClosePollResult {
  close: () => Promise<void>
  isClosing: boolean
  error: Error | null
}

/**
 * Closes a poll (sets endAt=now). Refuses when the active device's "creator"
 * name doesn't match poll.createdBy — honor-system identity, same posture as
 * the rest of the app.
 */
export const useClosePoll = ({ pollId, createdBy, activeCreator }: UseClosePollArgs): UseClosePollResult => {
  const [isClosing, setIsClosing] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const close = useCallback(async () => {
    if (activeCreator !== createdBy) {
      throw new Error('Active device is not the creator of this poll')
    }
    setIsClosing(true)
    setError(null)
    try {
      await closePollService(pollId)
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e))
      setError(err)
      throw err
    } finally {
      setIsClosing(false)
    }
  }, [pollId, createdBy, activeCreator])

  return { close, isClosing, error }
}
