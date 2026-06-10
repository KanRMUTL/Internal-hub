import type { HTMLAttributes, ReactNode } from 'react'
import styled, { css } from 'styled-components'
import type { ColorKeys, FontSizeKeys } from 'shared/styles'

/**
 * The Count primitive is the canonical "tabular numeric" text style for
 * counts, time durations, version numbers, and any other place a number
 * must align across rows. It applies `font-variant-numeric: tabular-nums`
 * by default (and the `tnum` OpenType feature) so `1` and `1` occupy the
 * same width, and `1,234` aligns with `5,678` in a table.
 *
 * Replaces the inlined `font-variant-numeric: tabular-nums;` that
 * appeared in 7 feature files (per F-11 of the audit). See
 * [[Concept: Inter Font Stack]] for the rule.
 */

export interface CountProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color'> {
  $size?: FontSizeKeys
  /** Color key from the theme's `colors` map. 'grey' resolves to `grey[500]`. */
  $color?: ColorKeys | 'text'
  $weight?: 'normal' | 'medium' | 'semibold' | 'bold'
  children: ReactNode
  as?: 'span' | 'div' | 'p'
  /** Optional: override the tabular-nums behavior. Defaults to `true`. */
  $tabular?: boolean
}

const CountSpan = styled.span<{
  $size: FontSizeKeys
  $color: ColorKeys | 'text'
  $weight: NonNullable<CountProps['$weight']>
  $tabular: boolean
}>`
  font-size: ${({ theme, $size }) => theme.fontSizes[$size]};
  font-weight: ${({ theme, $weight }) => theme.fontWeight[$weight]};
  font-variant-numeric: ${({ $tabular }) => ($tabular ? 'tabular-nums' : 'normal')};
  font-feature-settings: ${({ $tabular }) => ($tabular ? "'tnum'" : 'normal')};
  line-height: 1.4;

  ${({ theme, $color }) => {
    if ($color === 'text') {
      return css`
        color: ${theme.text};
      `
    }
    if ($color === 'grey') {
      return css`
        color: ${theme.colors.grey[500]};
      `
    }
    return css`
      color: ${theme.colors[$color]};
    `
  }}
`

const Count = ({
  $size = 'caption',
  $color = 'grey',
  $weight = 'normal',
  $tabular = true,
  children,
  className,
  as = 'span',
  ...rest
}: CountProps) => {
  if (as !== 'span') {
    // eslint-disable-next-line no-console
    console.warn(`Count: \`as={as}\` other than 'span' is not yet supported; rendering as span.`)
  }
  return (
    <CountSpan $size={$size} $color={$color} $weight={$weight} $tabular={$tabular} className={className} {...rest}>
      {children}
    </CountSpan>
  )
}

export default Count
