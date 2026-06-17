import { useState, useEffect } from 'react'
import styled, { css } from 'styled-components'

/**
 * The ProgressBar primitive replaces the inlined `Track` + `Fill` pattern
 * that `OptionResult` uses for vote percentages. The shape is generic
 * enough to back any future "X of Y" visualization (member quota, history
 * fullness, etc.) without re-rolling the styled components.
 *
 * Tone:
 * - `brand` — teal-led, used when the bar represents a leading / primary
 *   quantity (e.g. the leading poll option).
 * - `neutral` — grey-led, used for non-leading values.
 *
 * Sizes:
 * - `sm` 6px — compact bars (inline, in chips)
 * - `md` 8px — the `OptionResult` default
 *
 * See F-08 of [[2026-06-10 UX/UI consistency audit]].
 */

export type ProgressBarTone = 'brand' | 'neutral'
export type ProgressBarSize = 'sm' | 'md'

export interface ProgressBarProps {
  /** 0-100. Values outside this range are clamped. */
  value: number
  $tone?: ProgressBarTone
  $size?: ProgressBarSize
  /** Required for screen readers — the bar is purely visual. */
  'aria-label': string
  /** Optional: also expose as `role="progressbar"` with aria-valuenow. */
  role?: 'progressbar'
  className?: string
}

const HEIGHT: Record<ProgressBarSize, string> = {
  sm: '6px',
  md: '8px',
}

const Track = styled.div<{ $height: string }>`
  position: relative;
  height: ${({ $height }) => $height};
  background: ${({ theme }) => theme.colors.grey[100]};
  border-radius: 999px;
  overflow: hidden;
`

const Fill = styled.div<{ $width: number; $tone: ProgressBarTone }>`
  position: absolute;
  inset: 0 auto 0 0;
  width: ${({ $width }) => `${$width}%`};
  transition: width 240ms ${({ theme }) => theme.motion.easing.easeOut};
  ${({ $tone, theme }) =>
    $tone === 'brand'
      ? css`
          background: ${theme.colors.interactive};
        `
      : css`
          background: ${theme.colors.grey[300]};
        `}

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

const ProgressBar = ({
  value,
  $tone = 'neutral',
  $size = 'md',
  'aria-label': ariaLabel,
  role,
  className,
}: ProgressBarProps) => {
  const clamped = Math.max(0, Math.min(100, value))
  const rounded = Math.round(clamped)
  // Animate from 0 to target on mount, so the bar grows when results first appear.
  // Subsequent value changes use the width transition.
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(id)
  }, [])
  return (
    <Track
      $height={HEIGHT[$size]}
      className={className}
      role={role}
      aria-label={ariaLabel}
      aria-valuenow={role === 'progressbar' ? rounded : undefined}
      aria-valuemin={role === 'progressbar' ? 0 : undefined}
      aria-valuemax={role === 'progressbar' ? 100 : undefined}
    >
      <Fill $width={mounted ? clamped : 0} $tone={$tone} aria-hidden="true" />
    </Track>
  )
}

export default ProgressBar
