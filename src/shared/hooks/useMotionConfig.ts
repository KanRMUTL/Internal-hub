import { useMemo } from 'react'
import { useMotionPreference } from './useMotionPreference'
import { motion } from 'shared/styles/config'

// ponytail: 273-line file trimmed to only useMotionProps (1 caller: Textarea)
// All other hooks (useMotionTransition, useInteractionProps, useWillChange,
// useHardwareAcceleration, useOptimizedTransition, useAdaptiveMotionProps) had zero callers

export const useMotionConfig = () => {
  const prefersReducedMotion = useMotionPreference()

  const motionConfig = useMemo(() => {
    if (prefersReducedMotion) {
      return {
        duration: { fast: '0ms', medium: '0ms', slow: '0ms' },
        easing: { easeOut: 'linear', easeIn: 'linear', easeInOut: 'linear', bounce: 'linear' },
        scale: { hover: '1', active: '1', focus: '1' },
        transitions: {
          default: 'none', fast: 'none', slow: 'none', transform: 'none',
          opacity: 'opacity 0ms linear',
          colors: 'background-color 0ms linear, border-color 0ms linear, color 0ms linear',
          transformOpacity: 'none', boxShadow: 'none',
        },
        performance: { willChange: 'auto', hardwareAcceleration: false },
        framerTransition: { duration: 0 },
        shouldAnimate: false,
        animationPlayState: 'paused' as const,
      }
    }
    return {
      duration: motion.duration,
      easing: motion.easing,
      scale: motion.scale,
      transitions: motion.transitions,
      performance: { willChange: motion.performance.willChange, hardwareAcceleration: true },
      framerTransition: { duration: 0.18, ease: [0.165, 0.84, 0.44, 1] },
      shouldAnimate: true,
      animationPlayState: 'running' as const,
    }
  }, [prefersReducedMotion])

  return { ...motionConfig, prefersReducedMotion }
}

// ponytail: only caller is Textarea.tsx — all other exported hooks had zero callers
export const useMotionProps = (props: {
  initial?: Record<string, string | number>
  animate?: Record<string, string | number>
  exit?: Record<string, string | number>
  whileHover?: Record<string, string | number>
  whileTap?: Record<string, string | number>
  transition?: Record<string, string | number | number[]>
}) => {
  const { prefersReducedMotion, framerTransition } = useMotionConfig()

  return useMemo(() => {
    if (prefersReducedMotion) {
      return {
        initial: { opacity: props.initial?.opacity ?? 0 },
        animate: { opacity: props.animate?.opacity ?? 1 },
        exit: { opacity: props.exit?.opacity ?? 0 },
        transition: { duration: 0 },
      }
    }
    return { ...props, transition: props.transition || framerTransition }
  }, [props, prefersReducedMotion, framerTransition])
}
