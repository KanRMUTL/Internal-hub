import styled from 'styled-components'
import type { PollOption } from '../model/pollTypes'

const Tile = styled.label<{ $isChecked: boolean; $isDisabled: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  width: 100%;
  padding: ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ theme, $isChecked }) => ($isChecked ? theme.colors.interactive : theme.colors.grey[200])};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ theme, $isChecked }) => ($isChecked ? theme.colors.hover : theme.background.surface)};
  cursor: ${({ $isDisabled }) => ($isDisabled ? 'not-allowed' : 'pointer')};
  opacity: ${({ $isDisabled }) => ($isDisabled ? 0.5 : 1)};
  transition:
    border-color 180ms ${({ theme }) => theme.motion.easing.easeOut},
    background-color 180ms ${({ theme }) => theme.motion.easing.easeOut};
  font-family: inherit;
  font-size: ${({ theme }) => theme.fontSizes.base};
  color: ${({ theme }) => theme.text};

  &:focus-within {
    outline: none;
    box-shadow: ${({ theme }) => theme.shadow.focusVisible};
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

const HiddenCheckbox = styled.input.attrs({ type: 'checkbox' })`
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
  pointer-events: none;
`

const VisualBox = styled.span<{ $isChecked: boolean }>`
  width: 18px;
  height: 18px;
  border: 2px solid ${({ theme, $isChecked }) => ($isChecked ? theme.colors.interactive : theme.colors.grey[300])};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ theme, $isChecked }) => ($isChecked ? theme.colors.interactive : 'transparent')};
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.white};

  &::after {
    content: '\2713';
    font-size: ${({ theme }) => theme.fontSizes.caption};
    font-weight: bold;
    opacity: ${({ $isChecked }) => ($isChecked ? 1 : 0)};
    transition: opacity 120ms ${({ theme }) => theme.motion.easing.easeOut};
  }
`

interface OptionCheckboxProps {
  option: PollOption
  isChecked: boolean
  isDisabled: boolean
  onToggle: (optionId: string) => void
}

export const OptionCheckbox = ({ option, isChecked, isDisabled, onToggle }: OptionCheckboxProps) => (
  <Tile $isChecked={isChecked} $isDisabled={isDisabled}>
    <HiddenCheckbox
      checked={isChecked}
      disabled={isDisabled}
      onChange={() => !isDisabled && onToggle(option.id)}
      aria-label={option.label}
    />
    <VisualBox $isChecked={isChecked} aria-hidden="true" />
    <span>{option.label}</span>
  </Tile>
)
