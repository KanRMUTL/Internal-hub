import { useEffect, useState } from 'react'
import { collection, query, orderBy, onSnapshot, Query } from 'firebase/firestore'
import { db } from 'shared/config/firebase'
import { POLL_COLLECTION, POLL_ACTIVITY_COLLECTION } from '../config/pollConstants'
import type { PollActivityLog } from '../model/activityLogTypes'

interface UsePollActivityLogsResult {
  logs: PollActivityLog[]
  loading: boolean
  error: Error | null
}

export const usePollActivityLogs = (pollId: string): UsePollActivityLogsResult => {
  const [logs, setLogs] = useState<PollActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    if (!pollId) return

    const logsRef = collection(db, POLL_COLLECTION, pollId, POLL_ACTIVITY_COLLECTION)
    const logsQuery: Query = query(logsRef, orderBy('timestamp', 'desc'))

    const unsubscribe = onSnapshot(
      logsQuery,
      (snapshot) => {
        const result = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as PollActivityLog)
        setLogs(result)
        setLoading(false)
      },
      (err) => {
        setError(err)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [pollId])

  return { logs, loading, error }
}
