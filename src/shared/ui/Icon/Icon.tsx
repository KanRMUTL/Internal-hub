import { forwardRef, type ComponentType } from 'react'
import type { LucideProps } from 'lucide-react'

/**
 * The Icon primitive is a thin wrapper around `lucide-react` icons. The goal
 * is to standardize the two dimensions that drifted across the codebase:
 *
 * - **size**: 11 distinct `size={N}` values were used in src/ before the
 *   audit; this primitive maps a 5-step semantic scale to a fixed numeric
 *   scale that matches the typography scale (`caption 12 / sm 14 / base 16
 *   / lg 20 / xl 24`). Outliers (10, 11, 13, 18, 32) are rationalized to
 *   the nearest step at the call site.
 *
 * - **stroke**: 5 distinct `strokeWidth={N}` values (1.5, 1.75, 2, 2.25,
 *   2.5); reduced to 2 (`subtle` = 1.75, `normal` = 2). `2.25` and `2.5`
 *   are noise; `1.5` is too thin for product UI.
 *
 * @example
 *   import { Plus } from 'lucide-react'
 *   <Icon icon={Plus} $size="md" aria-label="Add" />
 *   <Icon icon={Plus} $size="md" /> // decorative (aria-hidden automatically)
 */

export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type IconStroke = 'subtle' | 'normal'

const ICON_SIZE_MAP: Record<IconSize, number> = {
  xs: 12, // caption
  sm: 14, // sm
  md: 16, // base
  lg: 20, // lg
  xl: 24, // xl
}

const ICON_STROKE_MAP: Record<IconStroke, number> = {
  subtle: 1.75,
  normal: 2,
}

export interface IconProps extends Omit<LucideProps, 'size' | 'strokeWidth'> {
  /** The lucide-react icon component to render. */
  icon: ComponentType<LucideProps>
  $size?: IconSize
  $stroke?: IconStroke
}

const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon(
  { icon: IconComponent, $size = 'md', $stroke = 'normal', ...rest },
  ref
) {
  return <IconComponent ref={ref} size={ICON_SIZE_MAP[$size]} strokeWidth={ICON_STROKE_MAP[$stroke]} {...rest} />
})

export default Icon
