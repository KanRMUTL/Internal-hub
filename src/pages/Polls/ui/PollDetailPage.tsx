import { useEffect } from 'react'
import { useParams, Navigate } from 'react-router-dom'
import { usePageHeader } from 'widgets/Layout'
import { PollDetail } from 'features/poll/ui'

export const PollDetailPage = () => {
  const { id = '' } = useParams<{ id: string }>()
  const { setSlots, clearSlots } = usePageHeader()

  useEffect(() => { setSlots({}); return clearSlots }, [setSlots, clearSlots])

  if (!id) return <Navigate to="/polls" replace />
  return <PollDetail pollId={id} />
}

export default PollDetailPage
