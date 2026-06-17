import { useState, useEffect } from 'react'
import { useParams, Navigate } from 'react-router-dom'
import { usePageHeader } from 'widgets/Layout'
import { PollDetail, ActivityLogModal } from 'features/poll/ui'
import { useDeviceId, deviceIdHash } from 'shared/hooks'
import { writePollActivityLog } from 'features/poll/services/writePollActivityLog'
import type { PollActivityLog } from 'features/poll/model/activityLogTypes'
export type { PollActivityType } from 'features/poll/model/activityLogTypes'
export type { PollActivityLog }

export const PollDetailPage = () => {
  const { id = '' } = useParams<{ id: string }>()
  const { setSlots, clearSlots } = usePageHeader()
  const deviceId = useDeviceId()
  const [logOpen, setLogOpen] = useState(false)

  useEffect(() => {
    setSlots({})
    return clearSlots
  }, [setSlots, clearSlots])

  useEffect(() => {
    if (!id) return
    writePollActivityLog({
      pollId: id,
      activityType: 'poll_viewed',
      deviceIdHash: deviceIdHash(deviceId),
      displayName: null,
      metadata: {},
    }).catch(() => {})
  }, [id, deviceId])

  if (!id) return <Navigate to="/polls" replace />
  return (
    <>
      <PollDetail pollId={id} onShowActivityLog={() => setLogOpen(true)} />
      <ActivityLogModal isOpen={logOpen} onClose={() => setLogOpen(false)} pollId={id} />
    </>
  )
}

export default PollDetailPage
