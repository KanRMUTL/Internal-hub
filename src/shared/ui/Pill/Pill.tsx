import type { ReactNode } from 'react'
import styled, { css } from 'styled-components'

/**
 * The Pill primitive replaces the inlined `border-radius: 999px + caption
 * uppercase + dot` shape that `PollStatusBadge` pioneered. Future module
 * status indicators (member-status, vote-status, room-state) should use
 * this primitive so the visual shape and tone palette are consistent.
 *
 * Tones:
 * - `brand` — teal-led, used for "live" / "active" states (e.g. open poll)
 * - `neutral` — grey-led, used for "scheduled" / "pending" / "default"
 * - `success`, `warning`, `danger`, `info` — semantic tones; the pill text
 *   uses the full semantic color, the background uses the brand `hover`
 *   tint at the same hue (so semantic pills don't bleed into a noisy
 *   multi-color list).
 *
 * See F-06 of [[2026-06-10 UX/UI consistency audit]].
 */

export type PillTone = 'brand' | 'neutral' | 'success' | 'warning' | 'danger' | 'info'

export interface PillProps {
  $tone?: PillTone
  /** Whether to render the leading dot. Defaults to true. */
  $showDot?: boolean
  children: ReactNode
  className?: string
  /** Optional ARIA role — `status` is a common default for state pills. */
  role?: string
  'aria-label'?: string
}

const StyledPill = styled.span<{ $tone: PillTone }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing['2xs']};
  padding: 2px ${({ theme }) => theme.spacing.xs};
  border-radius: 999px;
  font-size: ${({ theme }) => theme.fontSizes.caption};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: 0.02em;
  text-transform: uppercase;
  font-family: inherit;
  line-height: 1.5;
  white-space: nowrap;

  ${({ $tone, theme }) => {
    switch ($tone) {
      case 'brand':
        return css`
          color: ${theme.colors.interactive};
          background: ${theme.colors.hover};
        `
      case 'neutral':
        return css`
          color: ${theme.colors.grey[500]};
          background: ${theme.colors.grey[100]};
        `
      case 'success':
        return css`
          color: ${theme.colors.success};
          background: ${theme.colors.hover};
        `
      case 'warning':
        return css`
          color: ${theme.colors.warning};
          background: ${theme.colors.hover};
        `
      case 'danger':
        return css`
          color: ${theme.colors.danger};
          background: ${theme.colors.hover};
        `
      case 'info':
        return css`
          color: ${theme.colors.info};
          background: ${theme.colors.hover};
        `
    }
  }}
`

const PillDot = styled.span<{ $tone: PillTone }>`
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  flex-shrink: 0;
`

const Pill = ({
  $tone = 'neutral',
  $showDot = true,
  children,
  className,
  role,
  'aria-label': ariaLabel,
}: PillProps) => (
  <StyledPill $tone={$tone} className={className} role={role} aria-label={ariaLabel}>
    {$showDot && <PillDot $tone={$tone} aria-hidden="true" />}
    {children}
  </StyledPill>
)

export default Pill
