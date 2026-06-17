// ponytail: extracted from useFirestoreCollectionWithRetry and useFortuneHistory (identical copy-paste)
export const isRetriableError = (e: Error): boolean => {
  const m = e.message.toLowerCase()
  return m.includes('network') || m.includes('offline') || m.includes('timeout') ||
    m.includes('unavailable') || m.includes('internal') || m.includes('deadline-exceeded')
}
