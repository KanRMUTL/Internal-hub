import { useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import styled from 'styled-components'
import { usePageHeader } from 'widgets/Layout'
import { CreatePollForm } from 'features/poll/ui'

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.lg};
  max-width: 720px;
`

const Header = styled.header`
  display: flex;
  align-items: baseline;
  gap: ${({ theme }) => theme.spacing.md};
`

const Back = styled(Link)`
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
    <main id="main-content" role="main">
      <Wrap>
        <Header>
          <Back to="/polls" aria-label="Back to polls">← Polls</Back>
          <Title>New poll</Title>
        </Header>
        <CreatePollForm onCreated={(id) => navigate(`/polls/${id}`, { state: { newPollQuestion: 'created' } })} />
      </Wrap>
    </main>
  )
}

export default NewPollPage
