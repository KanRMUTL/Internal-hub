import styled from 'styled-components'
import type { PollVoter } from '../model/pollTypes'

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`

const Label = styled.label`
  font-size: ${({ theme }) => theme.fontSizes.caption};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.grey[500]};
`

const Select = styled.select`
  height: 40px;
  padding: 0 ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ theme }) => theme.colors.grey[200]};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ theme }) => theme.background.surface};
  color: ${({ theme }) => theme.text};
  font-family: inherit;
  font-size: ${({ theme }) => theme.fontSizes.base};

  &:focus-visible { outline: none; box-shadow: ${({ theme }) => theme.shadow.focusVisible}; }
`

interface VoterSelectorProps {
  voters: PollVoter[]
  activeVoterId: string | null
  onChange: (voterId: string) => void
  id: string
}

export const VoterSelector = ({ voters, activeVoterId, onChange, id }: VoterSelectorProps) => (
  <Wrap>
    <Label htmlFor={id}>Voting as</Label>
    <Select
      id={id}
      value={activeVoterId ?? ''}
      onChange={(e) => onChange(e.target.value)}
      aria-describedby={`${id}-help`}
    >
      <option value="" disabled>
        {voters.length === 0 ? 'No voters' : 'Select your name'}
      </option>
      {voters.map((v) => (
        <option key={v.id} value={v.id}>{v.name}</option>
      ))}
    </Select>
    <span id={`${id}-help`} style={{ position: 'absolute', left: -9999 }}>
      Pick the name you're voting as on this device.
    </span>
  </Wrap>
)
