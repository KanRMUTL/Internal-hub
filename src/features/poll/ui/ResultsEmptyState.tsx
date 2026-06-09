import styled from 'styled-components'

const Card = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.xl} ${({ theme }) => theme.spacing.md};
  text-align: center;
  color: ${({ theme }) => theme.colors.grey[500]};
  font-size: ${({ theme }) => theme.fontSizes.base};
`

const copy: Record<'vote-to-see' | 'hidden' | 'after-close', { title: string; body: string }> = {
  'vote-to-see': {
    title: 'Vote to see results',
    body: 'Results will appear here once you cast your vote.',
  },
  hidden: {
    title: 'Results are hidden',
    body: "This poll's creator has chosen to keep the results private.",
  },
  'after-close': {
    title: 'Results will appear when the poll closes',
    body: "For now, only the poll's creator can see results.",
  },
}

interface ResultsEmptyStateProps {
  variant: 'vote-to-see' | 'hidden' | 'after-close'
}

export const ResultsEmptyState = ({ variant }: ResultsEmptyStateProps) => {
  const { title, body } = copy[variant]
  return (
    <Card role="status" aria-label={title}>
      <strong>{title}</strong>
      <span>{body}</span>
    </Card>
  )
}
