import { motion } from 'motion/react'
import styled, { css } from 'styled-components'
import { EyeOff, Sparkles } from 'lucide-react'
import { Avatar } from 'shared/ui'

interface MemberChipModernProps {
  name: string
  isHighlighted?: boolean
  isActive?: boolean
  delay?: number
}

const Chip = styled(motion.div)<{ $highlighted: boolean; $inactive: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) =>
    `${theme.spacing['2xs']} ${theme.spacing.sm} ${theme.spacing['2xs']} ${theme.spacing['2xs']}`};
  color: ${({ theme }) => theme.text};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeight.medium};
  letter-spacing: -0.005em;
  transition:
    border-color 200ms ${({ theme }) => theme.motion.easing.easeOut},
    background-color 200ms ${({ theme }) => theme.motion.easing.easeOut},
    color 200ms ${({ theme }) => theme.motion.easing.easeOut};

  /* Inactive vocabulary mirrors the row treatment in
     MemberManagementModalModern so the chip in the Room page and the row in
     the manage modal speak the same "off" language: gray name + strikethrough
     + grayscale/faded avatar + EyeOff icon. Wrapper opacity is intentionally
     NOT used — dimming the whole element flattens the icon hierarchy and
     compounds with the avatar's own opacity. */
  ${({ $inactive }) =>
    $inactive &&
    css`
      background: transparent;
      .chip-name {
        color: oklch(60% 0.005 180);
        text-decoration: line-through;
        text-decoration-color: oklch(70% 0.005 180);
        text-decoration-thickness: 1px;
      }
      .chip-avatar {
        opacity: 0.4;
        filter: grayscale(0.4);
      }
      .chip-off-icon {
        color: oklch(60% 0.005 180);
      }
    `}
`

const MemberChipModern = ({ name, isHighlighted = false, isActive = true, delay = 0 }: MemberChipModernProps) => {
  return (
    <Chip
      $highlighted={isHighlighted}
      $inactive={!isActive}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      aria-label={isActive ? name : `${name} (off the wheel)`}
    >
      <Avatar className="chip-avatar" name={name} $size="sm" />
      <span className="chip-name">{name}</span>
      {isHighlighted && isActive && <Sparkles size={12} strokeWidth={2} aria-hidden="true" />}
      {!isActive && <EyeOff className="chip-off-icon" size={12} strokeWidth={1.75} aria-hidden="true" />}
    </Chip>
  )
}

export default MemberChipModern
