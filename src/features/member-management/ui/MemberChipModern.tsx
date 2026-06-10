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
    opacity 200ms ${({ theme }) => theme.motion.easing.easeOut};

  ${({ $inactive }) =>
    $inactive &&
    css`
      opacity: 0.55;
      background: transparent;
      .chip-name {
        text-decoration: line-through;
        text-decoration-color: oklch(75% 0.005 180);
        text-decoration-thickness: 1px;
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
    >
      <Avatar name={name} $size="sm" />
      <span className="chip-name">{name}</span>
      {isHighlighted && isActive && <Sparkles size={12} strokeWidth={2} aria-hidden="true" />}
      {!isActive && <EyeOff size={12} strokeWidth={1.75} aria-hidden="true" />}
    </Chip>
  )
}

export default MemberChipModern
