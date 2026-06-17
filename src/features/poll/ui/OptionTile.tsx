import styled from 'styled-components'
import { focusRing } from 'shared/styles/mixins/focusRing'
import type { PollOption } from '../model/pollTypes'

const Tile = styled.button<{ $isSelected: boolean; $isDisabled: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  width: 100%;
  padding: ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ theme, $isSelected }) => ($isSelected ? theme.colors.interactive : theme.colors.grey[200])};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ theme, $isSelected }) => ($isSelected ? theme.colors.hover : theme.background.surface)};
  text-align: left;
  cursor: ${({ $isDisabled }) => ($isDisabled ? 'not-allowed' : 'pointer')};
  opacity: ${({ $isDisabled }) => ($isDisabled ? 0.5 : 1)};
  transition:
    border-color 180ms ${({ theme }) => theme.motion.easing.easeOut},
    background-color 180ms ${({ theme }) => theme.motion.easing.easeOut};
  font-family: inherit;
  font-size: ${({ theme }) => theme.fontSizes.base};
  color: ${({ theme }) => theme.text};

  ${focusRing}
`

const Radio = styled.span<{ $isSelected: boolean }>`
  width: 18px;
  height: 18px;
  border: 2px solid ${({ theme, $isSelected }) => ($isSelected ? theme.colors.interactive : theme.colors.grey[300])};
  border-radius: 50%;
  background: ${({ theme, $isSelected }) => ($isSelected ? theme.colors.interactive : 'transparent')};
  flex-shrink: 0;
  transition: background-color 180ms ${({ theme }) => theme.motion.easing.easeOut},
    border-color 180ms ${({ theme }) => theme.motion.easing.easeOut};

  &::after {
    content: '';
    display: block;
    width: 6px;
    height: 6px;
    margin: 4px auto 0;
    border-radius: 50%;
    background: ${({ theme }) => theme.colors.white};
    transform: scale(${({ $isSelected }) => ($isSelected ? 1 : 0)});
    transition: transform 180ms ${({ theme }) => theme.motion.easing.easeOut};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
    &::after {
      transition: none;
    }
  }
`

interface OptionTileProps {
  option: PollOption
  isSelected: boolean
  isDisabled: boolean
  onSelect: () => void
}

export const OptionTile = ({ option, isSelected, isDisabled, onSelect }: OptionTileProps) => (
  <Tile
    type="button"
    role="radio"
    aria-checked={isSelected}
    $isSelected={isSelected}
    $isDisabled={isDisabled}
    disabled={isDisabled}
    onClick={onSelect}
  >
    <Radio $isSelected={isSelected} aria-hidden="true" />
    <span>{option.label}</span>
  </Tile>
)
