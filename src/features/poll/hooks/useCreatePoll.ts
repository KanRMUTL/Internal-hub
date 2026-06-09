import { useState, useCallback } from 'react'
import { createPoll as createPollService } from '../services/createPoll'
import type { CreatePollInput } from '../model/pollTypes'

interface UseCreatePollResult {
  createPoll: (input: CreatePollInput) => Promise<string>
  isCreating: boolean
  error: Error | null
}

/**
 * Owns the form-submit lifecycle for a new poll: tracks in-flight state and
 * the last error so the form can disable submit + surface a FlashAlert.
 */
export const useCreatePoll = (): UseCreatePollResult => {
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const createPoll = useCallback(async (input: CreatePollInput): Promise<string> => {
    setIsCreating(true)
    setError(null)
    try {
      const id = await createPollService(input)
      return id
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e))
      setError(err)
      throw err
    } finally {
      setIsCreating(false)
    }
  }, [])

  return { createPoll, isCreating, error }
}
