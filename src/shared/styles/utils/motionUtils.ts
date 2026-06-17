import { motion } from '../config'

// ponytail: trimmed from 797 lines to ~60. Only 4 functions were ever called
// (motionTransition, getScale, createInteractionProps, createPerformantMotionProps).
// All other exports were dead code.

export const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const getMotionValue = (normalValue: string, reducedValue?: string): string =>
  prefersReducedMotion() ? (reducedValue || motion.reducedMotion.transitions) : normalValue

const getWillChange = (properties: string | string[]): string => {
  if (prefersReducedMotion()) return 'auto'
  const props = Array.isArray(properties) ? properties : [properties]
  const mapped = props.map((p) => {
    if (['x', 'y', 'scale', 'rotate'].includes(p)) return 'transform'
    if (['backgroundColor', 'background-color'].includes(p)) return 'background-color'
    if (['borderColor', 'border-color'].includes(p)) return 'border-color'
    return p
  })
  return [...new Set(mapped)].join(', ')
}

const getDuration = (type: keyof typeof motion.duration = 'medium') =>
  getMotionValue(motion.duration[type], motion.reducedMotion.duration)

const getEasing = (type: keyof typeof motion.easing = 'easeInOut') =>
  getMotionValue(motion.easing[type], motion.reducedMotion.easing)

const createTransition = (
  properties: string | string[],
  duration: keyof typeof motion.duration = 'medium',
  easing: keyof typeof motion.easing = 'easeInOut',
): string => {
  const props = Array.isArray(properties) ? properties.join(', ') : properties
  if (prefersReducedMotion()) return motion.reducedMotion.transitions
  return `${props} ${getDuration(duration)} ${getEasing(easing)}`
}

// Used by Button.tsx, Textarea.tsx
export const motionTransition = (
  properties: string | string[],
  duration: keyof typeof motion.duration = 'medium',
  easing: keyof typeof motion.easing = 'easeInOut',
  optimize = true,
) => `
  transition: ${createTransition(properties, duration, easing)};
  ${optimize ? `will-change: ${getWillChange(properties)};` : ''}
  @media (prefers-reduced-motion: reduce) {
    transition: ${motion.reducedMotion.transitions};
    will-change: auto;
  }
`

// Used by Button.tsx
export const getScale = (scaleType: keyof typeof motion.scale = 'hover') =>
  getMotionValue(motion.scale[scaleType], motion.reducedMotion.scale)

// Used by Modal.tsx
export const createInteractionProps = (props: {
  whileHover?: Record<string, string | number>
  whileTap?: Record<string, string | number>
}) => prefersReducedMotion() ? {} : props

// Used by Modal.tsx
export const createPerformantMotionProps = (props: {
  initial?: Record<string, string | number>
  animate?: Record<string, string | number>
  exit?: Record<string, string | number>
  transition?: Record<string, string | number | number[]>
}) => {
  if (prefersReducedMotion()) {
    return {
      initial: { opacity: props.initial?.opacity ?? 0 },
      animate: { opacity: props.animate?.opacity ?? 1 },
      exit: { opacity: props.exit?.opacity ?? 0 },
      transition: { duration: 0 },
    }
  }
  return { ...props }
}
