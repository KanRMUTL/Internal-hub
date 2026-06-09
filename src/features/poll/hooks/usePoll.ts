import { useMemo } from 'react'
import { doc, DocumentReference, DocumentData } from 'firebase/firestore'
import { db } from 'shared/config/firebase'
import useFirestoreDocument from 'shared/hooks/useFirestoreDocument'
import { POLL_COLLECTION } from '../config/pollConstants'
import type { Poll } from '../model/pollTypes'

interface UsePollResult {
  poll: Poll | null
  loading: boolean
  error: Error | null
}

/**
 * Subscribes to a single poll document. Pass empty string to skip the
 * subscription (the underlying hook will short-circuit).
 */
export const usePoll = (pollId: string): UsePollResult => {
  const ref = useMemo<DocumentReference<DocumentData> | null>(
    () => (pollId ? doc(db, POLL_COLLECTION, pollId) : null),
    [pollId]
  )
  const { data, loading, error } = useFirestoreDocument<Poll>(ref)
  return { poll: data, loading, error }
}
