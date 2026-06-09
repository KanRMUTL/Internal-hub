export type PollChoiceMode = 'single' | 'multi'

export type PollStatus = 'scheduled' | 'open' | 'closed'

export type PollVisibilityWhen = 'live' | 'after-vote' | 'hidden' | 'after-close'

export interface PollVisibility {
  when: PollVisibilityWhen
  showVoters: boolean
}

export type PollStartMode = 'immediate' | 'scheduled'
export type PollEndMode = 'duration' | 'specific'

export interface PollTiming {
  startMode: PollStartMode
  startAt: string
  endMode: PollEndMode
  durationDays: number
  durationHours: number
  endAt: string
}

export interface Poll {
  id: string
  question: string
  options: PollOption[]
  singleChoice: boolean
  visibility: PollVisibility
  timing: PollTiming
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface PollOption {
  id: string
  label: string
}

export interface PollVote {
  id: string
  optionIds: string[]
  displayName: string | null
  castAt: string
}

export interface CreatePollInput {
  question: string
  options: PollOption[]
  singleChoice: boolean
  visibility: PollVisibility
  timing: PollTiming
  createdBy: string
}
