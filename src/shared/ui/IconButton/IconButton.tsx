import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import styled, { css } from 'styled-components'
import { focusRing } from 'shared/styles/mixins/focusRing'

/**
 * The IconButton primitive replaces the inlined icon-only button in
 * `RoomItem.MoreBtn` (28×28 with a `::before` 44×44 touch target). It also
 * serves as the foundation for any future toolbar actions, card menus, and
 * a11y-compliant icon triggers.
 *
 * Key behavior:
 * - `aria-label` is required (the button has no text content, so screen
 *   readers need a label).
 * - `$touchTarget="wcag"` expands the clickable region to 44×44 via a
 *   `::before` pseudo-element, while the visual button stays at the
 *   requested `$size`. This matches the WCAG 2.5.5 target-size guideline.
 * - `focusRing` mixin is applied for keyboard focus styles.
 * - The button is `aria-busy` aware (spinner shown via `$loading`).
 *
 * The visual style is intentionally minimal — color, hover state, and
 * border are the caller's responsibility. This primitive owns the *behavior*
 * (touch target, focus, loading) and the *size*; the visual surface is
 * something the consuming card/menu/page applies on top.
 */

export type IconButtonSize = 'sm' | 'md'
export type IconButtonTouchTarget = 'none' | 'wcag'

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  $size?: IconButtonSize
  $touchTarget?: IconButtonTouchTarget
  /** Required: the accessible name for the button. */
  'aria-label': string
  $loading?: boolean
  $loadingText?: string
  children: ReactNode
  className?: string
}

const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    $size = 'sm',
    $touchTarget = 'wcag',
    $loading = false,
    $loadingText = 'Loading...',
    'aria-label': ariaLabel,
    disabled,
    children,
    className,
    type = 'button',
    ...rest
  },
  ref
) {
  const isDisabled = disabled || $loading
  return (
    <StyledButton
      ref={ref}
      type={type}
      $size={$size}
      $touchTarget={$touchTarget}
      $loading={$loading}
      className={className}
      disabled={isDisabled}
      aria-label={$loading ? $loadingText : ariaLabel}
      aria-busy={$loading || undefined}
      {...rest}
    >
      {children}
    </StyledButton>
  )
})

export default IconButton

const StyledButton = styled.button<{
  $size: IconButtonSize
  $touchTarget: IconButtonTouchTarget
  $loading: boolean
}>`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  background: transparent;
  border: 0;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  color: ${({ theme }) => theme.colors.grey[500]};
  cursor: pointer;
  font-family: inherit;
  transition: color ${({ theme }) => theme.motion.duration.fast} ${({ theme }) => theme.motion.easing.easeOut};

  /* Visual size: 28 (sm) or 36 (md). */
  ${({ $size }) => {
    const dim = $size === 'sm' ? '28px' : '36px'
    return css`
      width: ${dim};
      height: ${dim};
    `
  }}

  /* Expand the clickable region to WCAG's 44×44 target size while keeping the
   * visual size at $size. */
  ${({ $touchTarget, theme }) =>
    $touchTarget === 'wcag' &&
    css`
      &::before {
        content: '';
        position: absolute;
        inset: -${theme.spacing.sm};
      }
    `}

  &:hover:not(:disabled) {
    color: ${({ theme }) => theme.text};
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  ${focusRing}

  ${({ $loading }) =>
    $loading &&
    css`
      cursor: progress;
    `}

  @media (prefers-reduced-motion: reduce) {
    transition: ${({ theme }) => theme.motion.reducedMotion.transitions};
  }
`
