/**
 * Format the gap between a future time and `now` as a short human string.
 * ≤ 1h: "in mm:ss"; > 1h: "at 3:45pm" (or "at 3:45pm on Jun 15" if not today).
 */
export const formatTimeRemaining = (target: Date, now: Date): string => {
  const diffMs = target.getTime() - now.getTime()
  if (diffMs <= 0) return 'now'
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 60) {
    const secs = Math.floor((diffMs % 60_000) / 1000)
    return `in ${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `at ${formatAbsolute(target, now)}`
}

export const formatAbsolute = (target: Date, now?: Date): string => {
  const sameDay = now && isSameDay(target, now)
  const time = target.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  if (sameDay) return time
  return `${target.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, ${time}`
}

const isSameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
