import { Pill } from 'shared/ui'
import type { PillTone } from 'shared/ui'
import type { PollStatus } from '../model/pollTypes'

const labels: Record<PollStatus, string> = {
  open: 'Open',
  scheduled: 'Scheduled',
  closed: 'Closed',
}

// Map poll status to Pill tone. Future "live" / "starting soon" status
// additions can extend this map without touching the visual primitive.
const tones: Record<PollStatus, PillTone> = {
  open: 'brand',
  scheduled: 'neutral',
  closed: 'neutral',
}

export const PollStatusBadge = ({ status }: { status: PollStatus }) => (
  <Pill $tone={tones[status]} role="status" aria-label={`Poll status: ${labels[status]}`}>
    {labels[status]}
  </Pill>
)
