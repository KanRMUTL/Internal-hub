import { memberAvatarBackground, memberAvatarText } from 'entities/member'
import styled from 'styled-components'

/**
 * The Avatar primitive replaces the inlined `border-radius: 50% + member-color
 * background + initial character` markup that was duplicated 15 times across
 * 8 feature files. The visual logic (color from name via the OKLCH palette
 * in `entities/member`) was already centralized; this primitive centralizes
 * the markup.
 *
 * Sizes:
 * - `sm` 24px — chip / list inline
 * - `md` 32px — list row
 * - `lg` 48px — modal / hero
 *
 * Special cases that are NOT this primitive:
 * - the wheel segment labels (different shape, animated)
 * - the 96-120px winner badge in the winner modal (custom glow, animated)
 * These are kept custom in their respective files.
 *
 * Pure presentational: motion is added by the parent via `MotionWrapper` if
 * desired (per ADR-006's open question #2 — motion is layered, not
 * co-located).
 */

export type AvatarSize = 'sm' | 'md' | 'lg'

export interface AvatarProps {
  /** The member's display name. Drives both the initial character and the
   * background/text colors via the `entities/member` helpers. */
  name: string
  $size?: AvatarSize
  /** Defaults to `true` (decorative). Set to `false` for an interactive
   * parent (e.g. a clickable member chip) where the avatar is the label. */
  $decorative?: boolean
  className?: string
}

const AVATAR_DIMENSIONS: Record<AvatarSize, { size: number; fontSize: string; fontWeight: number }> = {
  sm: { size: 24, fontSize: '11px', fontWeight: 600 },
  md: { size: 32, fontSize: '13px', fontWeight: 600 },
  lg: { size: 48, fontSize: '16px', fontWeight: 600 },
}

const AvatarSpan = styled.span<{
  $size: number
  $bg: string
  $textColor: string
  $fontSize: string
  $fontWeight: number
}>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: ${({ $size }) => `${$size}px`};
  height: ${({ $size }) => `${$size}px`};
  border-radius: 50%;
  background: ${({ $bg }) => $bg};
  color: ${({ $textColor }) => $textColor};
  font-size: ${({ $fontSize }) => $fontSize};
  font-weight: ${({ $fontWeight }) => $fontWeight};
  flex-shrink: 0;
  user-select: none;
  font-variant-numeric: tabular-nums;
  line-height: 1;
`

const Avatar = ({ name, $size = 'md', $decorative = true, className }: AvatarProps) => {
  const initial = name.trim().charAt(0).toUpperCase() || '?'
  const { size, fontSize, fontWeight } = AVATAR_DIMENSIONS[$size]
  return (
    <AvatarSpan
      $size={size}
      $bg={memberAvatarBackground(name)}
      $textColor={memberAvatarText(name)}
      $fontSize={fontSize}
      $fontWeight={fontWeight}
      className={className}
      aria-hidden={$decorative ? 'true' : undefined}
    >
      {initial}
    </AvatarSpan>
  )
}

export default Avatar
