import { describe, it, expect } from 'vitest'
import { pollStatus } from './pollStatus'
import type { Poll } from './pollTypes'

const basePoll: Poll = {
  id: 'p1',
  question: 'q',
  options: [],
  singleChoice: true,
  visibility: { when: 'live', showVoters: true },
  timing: {
    startMode: 'immediate',
    startAt: '2026-06-08T10:00:00.000Z',
    endMode: 'duration',
    durationDays: 0,
    durationHours: 1,
    endAt: '2026-06-08T11:00:00.000Z',
  },
  createdBy: 'Alice',
  createdAt: '2026-06-08T09:00:00.000Z',
  updatedAt: '2026-06-08T09:00:00.000Z',
}

describe('pollStatus', () => {
  it('returns scheduled when now < startAt', () => {
    expect(pollStatus(basePoll, new Date('2026-06-08T09:59:00.000Z'))).toBe('scheduled')
  })

  it('returns open at the instant of startAt', () => {
    expect(pollStatus(basePoll, new Date('2026-06-08T10:00:00.000Z'))).toBe('open')
  })

  it('returns open between startAt and endAt', () => {
    expect(pollStatus(basePoll, new Date('2026-06-08T10:30:00.000Z'))).toBe('open')
  })

  it('returns closed at the instant of endAt', () => {
    expect(pollStatus(basePoll, new Date('2026-06-08T11:00:00.000Z'))).toBe('closed')
  })

  it('returns closed after endAt', () => {
    expect(pollStatus(basePoll, new Date('2026-06-08T12:00:00.000Z'))).toBe('closed')
  })

  it('throws when startAt >= endAt (invalid poll)', () => {
    const invalid: Poll = { ...basePoll, timing: { ...basePoll.timing, startAt: basePoll.timing.endAt } }
    expect(() => pollStatus(invalid, new Date('2026-06-08T10:30:00.000Z'))).toThrow()
  })
})
