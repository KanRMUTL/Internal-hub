import { useState } from 'react'

const DEVICE_ID_KEY = 'internal-hub/deviceId'

const generateUUID = (): string => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  // Fallback for environments without crypto.randomUUID
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

/**
 * Returns a stable per-device UUID. Generates one on first call (persisted
 * to localStorage). Falls back to sessionStorage if localStorage is
 * unavailable (e.g., Safari private mode), and finally to an in-memory
 * UUID for the lifetime of the page. The value is stable for the
 * lifetime of the hook instance.
 */
export const useDeviceId = (): string => {
  const [id] = useState<string>(() => {
    try {
      const stored = localStorage.getItem(DEVICE_ID_KEY)
      if (stored) return stored
    } catch {
      // localStorage unavailable; try sessionStorage
    }
    try {
      const sessionStored = sessionStorage.getItem(DEVICE_ID_KEY)
      if (sessionStored) return sessionStored
    } catch {
      // sessionStorage also unavailable; fall through to generation
    }
    const fresh = generateUUID()
    try {
      localStorage.setItem(DEVICE_ID_KEY, fresh)
    } catch {
      try {
        sessionStorage.setItem(DEVICE_ID_KEY, fresh)
      } catch {
        // last-resort: in-memory only
      }
    }
    return fresh
  })
  return id
}

/**
 * Short base64-encoded hash of a device UUID, used as a Firestore doc id
 * for votes (prettier + faster to index than the raw UUID).
 */
export const deviceIdHash = (deviceId: string): string => {
  try {
    return btoa(deviceId).slice(0, 24)
  } catch {
    return deviceId.slice(0, 24)
  }
}
