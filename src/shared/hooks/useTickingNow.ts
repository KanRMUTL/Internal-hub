import { useState, useEffect } from 'react'

/**
 * Returns a Date that ticks every `intervalMs` milliseconds. Use this in
 * place of a one-shot `useMemo(() => new Date(), [])` when the consumer
 * needs the current time to stay current for the lifetime of the
 * component (e.g. for deriving poll status from a time window that can
 * change via a "End now" write, or for time-remaining copy).
 *
 * The default interval (30s) is a balance between accuracy and re-render
 * churn: a poll's status can change at most once per window boundary, and
 * the time-remaining copy is at most a few seconds stale.
 */
export const useTickingNow = (intervalMs: number = 30_000): Date => {
  const [now, setNow] = useState<Date>(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])

  return now
}
