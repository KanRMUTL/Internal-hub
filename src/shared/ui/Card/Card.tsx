import { ReactNode } from 'react'
import styled, { css } from 'styled-components'
import { motion } from 'motion/react'
import Box from '../Box'
import { BorderWidthKeys, ColorKeys, ShadowKeys, BorderRadiusKeys } from 'shared/styles'

interface BorderStyle {
  width: BorderWidthKeys
  color: ColorKeys
  style: string
}

export type CardVariant = 'surface' | 'container' | 'inset'

interface CardProps {
  /**
   * The card variant. See ADR-006.
   * - `surface` (default): the standard Direction 7 card — `surface` background,
   *   1px `border.subtle` border, `borderRadius.lg`. Hover lifts to `cardHover` shadow
   *   and the border moves to `border.interactive`. Used for `RoomItem`, `PollCard`,
   *   list rows, etc.
   * - `container`: a larger padded card — `surface` background, 1px border, `borderRadius.xl`,
   *   generous internal padding. Used for `HeroCard`, `SideCard` in `RoomPage`,
   *   modal sections.
   * - `inset`: a subtle nested surface — same background, 1px `border.subtle`, no
   *   shadow. Used when a card is inside another card and we need a "slot" feel
   *   without a hard border.
   *
   * All variants share the same `transition: border-color 180ms easeOut` baseline.
   */
  $variant?: CardVariant
  $border?: BorderStyle
  $shadow?: ShadowKeys
  $rounded?: BorderRadiusKeys
  $interactive?: boolean
  $padding?: 'sm' | 'md' | 'lg' | 'xl'
  children?: ReactNode
  className?: string
  onClick?: () => void
}

const Card = ({
  $variant = 'surface',
  $border,
  $shadow,
  $rounded,
  $interactive = false,
  $padding = 'md',
  children,
  className,
  onClick,
  ...rest
}: CardProps) => {
  // Per-variant defaults. Explicit $shadow / $rounded / $padding always override.
  const variantDefaults: Record<
    CardVariant,
    { shadow: ShadowKeys; rounded: BorderRadiusKeys; padding: 'sm' | 'md' | 'lg' | 'xl' }
  > = {
    surface: { shadow: 'none', rounded: 'lg', padding: 'md' },
    container: { shadow: 'card', rounded: 'xl', padding: 'xl' },
    inset: { shadow: 'none', rounded: 'lg', padding: 'md' },
  }
  const defaults = variantDefaults[$variant]
  const resolvedShadow = $shadow ?? defaults.shadow
  const resolvedRounded = $rounded ?? defaults.rounded
  const resolvedPadding = $padding ?? defaults.padding

  const Component = $interactive ? motion.div : 'div'

  const motionProps = $interactive
    ? {
        whileHover: {
          scale: 1.01,
          transition: { duration: 0.15, ease: [0.0, 0.0, 0.2, 1] },
        },
        whileTap: {
          scale: 0.99,
          transition: { duration: 0.1, ease: [0.4, 0.0, 1, 1] },
        },
        transition: {
          duration: 0.25,
          ease: [0.4, 0.0, 0.2, 1],
        },
      }
    : {}

  return (
    <StyledCard
      as={Component}
      $variant={$variant}
      $border={$border}
      $shadow={resolvedShadow}
      $rounded={resolvedRounded}
      $interactive={$interactive}
      $padding={resolvedPadding}
      className={className}
      onClick={onClick}
      {...motionProps}
      {...rest}
    >
      {children}
    </StyledCard>
  )
}

export default Card

const StyledCard = styled(Box)<CardProps>`
  position: relative;
  background-color: ${({ theme }) => theme.background.surface};
  transition: ${({ theme }) => theme.motion.transitions.default};

  /* Border — driven by variant, overridable via $border. */
  ${({ theme, $variant = 'surface' }) => css`
    border: 1px solid ${$variant === 'inset' ? theme.colors.border.subtle : theme.colors.grey[200]};
  `}
  ${({ theme, $border }) => $border?.width && `border-width: ${theme.borderWidth[$border.width]};`}
  ${({ $border }) => $border?.style && `border-style: ${$border.style};`}
  ${({ theme, $border }) => $border?.color && `border-color: ${theme.colors[$border.color]};`}

  /* Border radius */
  ${({ theme, $rounded = 'lg' }) => css`
    border-radius: ${theme.borderRadius[$rounded]};
  `}

  /* Shadow */
  ${({ theme, $shadow }) =>
    $shadow &&
    css`
      box-shadow: ${theme.shadow[$shadow]};
    `}

  /* Padding variants */
  ${({ theme, $padding = 'md' }) => {
    const paddingConfig: Record<NonNullable<CardProps['$padding']>, string> = {
      sm: theme.spacing.sm,
      md: theme.spacing.md,
      lg: theme.spacing.lg,
      xl: theme.spacing.xl,
    }
    return css`
      padding: ${paddingConfig[$padding]};
    `
  }}

  /* Interactive states */
  ${({ $interactive, theme }) =>
    $interactive &&
    css`
      cursor: pointer;

      &:hover {
        box-shadow: ${theme.shadow.md};

        /* Enhanced background contrast for better readability */
        background-color: ${theme.background.surface};
        filter: brightness(1.02);
      }

      &:focus {
        outline: none;
        box-shadow:
          ${theme.shadow.lg},
          0 0 0 3px ${theme.colors.focus};
        border-color: ${theme.colors.primary};
      }

      &:active {
        box-shadow: ${theme.shadow.sm};
      }
    `}

  /* Dark theme enhancements */
  ${({ theme, $interactive }) =>
    theme.mode === 'dark' &&
    css`
      background-color: ${theme.background.surface};
      border-color: ${theme.colors.grey[700]};

      ${$interactive &&
      css`
        &:hover {
          border-color: ${theme.colors.grey[600]};
          background-color: ${theme.background.surface};
          filter: brightness(1.05);
        }
      `}
    `}

  /* Reduced motion support */
  @media (prefers-reduced-motion: reduce) {
    transition: ${({ theme }) => theme.motion.reducedMotion.transitions};
  }
`
