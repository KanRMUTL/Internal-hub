import { useMemo, useCallback } from 'react'
import { collection, query, orderBy, Query, DocumentData } from 'firebase/firestore'
import { db } from 'shared/config/firebase'
import useFirestoreCollectionWithRetry from 'shared/hooks/useFirestoreCollectionWithRetry'
import { POLL_COLLECTION } from '../config/pollConstants'
import { pollStatus } from '../model/pollStatus'
import type { Poll } from '../model/pollTypes'

interface UsePollListResult {
  polls: Poll[]
  loading: boolean
  error: Error | null
  retry: () => void
  retryCount: number
  partition: (now: Date) => { open: Poll[]; scheduled: Poll[]; closed: Poll[] }
}

/**
 * Subscribes to all polls (ordered by createdAt desc). Exposes a `partition`
 * helper that groups polls by status at a given moment. The list page uses
 * the partition output to render Open / Scheduled / Closed sections.
 */
export const usePollList = (): UsePollListResult => {
  const q = useMemo<Query<DocumentData>>(() => query(collection(db, POLL_COLLECTION), orderBy('createdAt', 'desc')), [])
  const { data, loading, error, retry, retryCount } = useFirestoreCollectionWithRetry<Poll>(q, {
    maxRetries: 3,
    retryDelay: 1000,
  })
  const polls = data ?? []

  const partition = useCallback(
    (now: Date) => {
      const open: Poll[] = []
      const scheduled: Poll[] = []
      const closed: Poll[] = []
      for (const p of polls) {
        const s = pollStatus(p, now)
        if (s === 'open') open.push(p)
        else if (s === 'scheduled') scheduled.push(p)
        else closed.push(p)
      }
      return { open, scheduled, closed }
    },
    [polls]
  )

  return { polls, loading, error, retry, retryCount, partition }
}
