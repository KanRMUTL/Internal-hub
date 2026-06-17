import { useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import styled from 'styled-components'
import { ArrowLeft } from 'lucide-react'
import { Icon } from 'shared/ui'
import { usePageHeader } from 'widgets/Layout'
import { CreatePollForm } from 'features/poll/ui'

const Page = styled.main`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xl};
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
`

const Header = styled.header`
  display: flex;
  align-items: baseline;
  gap: ${({ theme }) => theme.spacing.md};
`

const Back = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm};
  margin: -${({ theme }) => theme.spacing.xs} -${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  font-size: ${({ theme }) => theme.fontSizes.caption};
  color: ${({ theme }) => theme.colors.grey[500]};
  text-decoration: none;
  &:hover { color: ${({ theme }) => theme.text}; }
`

const Title = styled.h1`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes['2xl']};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: -0.025em;
`

export const NewPollPage = () => {
  const navigate = useNavigate()
  const { setSlots, clearSlots } = usePageHeader()

  useEffect(() => { setSlots({}); return clearSlots }, [setSlots, clearSlots])

  return (
    <Page id="main-content">
      <Header>
        <Back to="/polls" aria-label="Back to polls">
          <Icon icon={ArrowLeft} $size="xs" aria-hidden="true" />
          Polls
        </Back>
        <Title>New poll</Title>
      </Header>
      <CreatePollForm onCreated={(id) => navigate(`/polls/${id}`, { state: { newPollQuestion: 'created' } })} />
    </Page>
  )
}

export default NewPollPage
