export type PollVisibility = 'transparent' | 'anonymous'

export type PollStatus = 'scheduled' | 'open' | 'closed'

export interface PollOption {
  id: string
  label: string
}

export interface PollVoter {
  id: string
  name: string
  color: string
}

export interface Poll {
  id: string
  question: string
  options: PollOption[]
  voters: PollVoter[]
  startAt: string
  endAt: string
  visibility: PollVisibility
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface PollVote {
  id: string // doc id == voterId
  voterId: string
  voterName: string
  optionId: string
  castAt: string
}

export interface CreatePollInput {
  question: string
  options: PollOption[]
  voters: PollVoter[]
  startAt: string
  endAt: string
  visibility: PollVisibility
  createdBy: string
}
