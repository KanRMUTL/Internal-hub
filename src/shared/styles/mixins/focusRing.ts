import { css } from 'styled-components'

/**
 * The canonical focus-ring rule, used by every interactive surface. See
 * [[ADR-006: Presentational components own no visual containers]] — presentational
 * components may compose with this mixin, but no component should hand-roll
 * its own `:focus-visible` rule.
 *
 * The pattern:
 *   &:focus { outline: none; }
 *   &:focus-visible { box-shadow: theme.shadow.focusVisible; }
 *   &:focus:not(:focus-visible) { box-shadow: theme.shadow.focus; }
 *
 * The `focus` fallback covers browsers that don't support `:focus-visible`
 * (older Safari builds, some headless test environments). The
 * `prefers-reduced-motion` block is a no-op for focus state but is the
 * established pattern in this codebase; included so callers don't need to
 * add it themselves.
 */
export const focusRing = css`
  &:focus {
    outline: none;
  }

  &:focus-visible {
    outline: none;
    box-shadow: ${({ theme }) => theme.shadow.focusVisible};
  }

  &:focus:not(:focus-visible) {
    box-shadow: ${({ theme }) => theme.shadow.focus};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: ${({ theme }) => theme.motion.reducedMotion.transitions};
  }
`
