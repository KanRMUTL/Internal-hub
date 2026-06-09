import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useDeviceId } from '../useDeviceId'

describe('useDeviceId', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  it('returns a UUID-shaped string', () => {
    const { result } = renderHook(() => useDeviceId())
    expect(result.current).toMatch(/^[0-9a-f-]{36}$/i)
  })

  it('returns the same value on remount when localStorage already has one', () => {
    localStorage.setItem('internal-hub/deviceId', '11111111-2222-3333-4444-555555555555')
    const a = renderHook(() => useDeviceId())
    const b = renderHook(() => useDeviceId())
    expect(a.result.current).toBe('11111111-2222-3333-4444-555555555555')
    expect(b.result.current).toBe(a.result.current)
  })

  it('persists the generated id to localStorage on first render', () => {
    const { result } = renderHook(() => useDeviceId())
    expect(localStorage.getItem('internal-hub/deviceId')).toBe(result.current)
  })

  it('falls back to a sessionStorage value if localStorage is unavailable', () => {
    const original = Storage.prototype.getItem
    let useSession = false
    Storage.prototype.getItem = (key: string) => {
      if (key === 'internal-hub/deviceId' && !useSession) {
        useSession = true
        throw new Error('QuotaExceededError')
      }
      return original.call(this, key)
    }
    try {
      const { result } = renderHook(() => useDeviceId())
      expect(result.current).toBeTruthy()
      expect(typeof result.current).toBe('string')
    } finally {
      Storage.prototype.getItem = original
    }
  })
})
