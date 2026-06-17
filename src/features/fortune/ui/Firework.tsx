import { motion, useReducedMotion } from 'motion/react'

interface FireworkProps {
  /** Anchor color — the winner's wedge color, threaded through so the burst
   *  reads as "the wheel landed on this person" rather than a generic
   *  celebration. */
  color: string
  /** Brand accent (theme.colors.primary). Pulls the burst onto the brand
   *  ramp; without it the whole thing would lean too consumer-app. */
  accent: string
  /** Particle count. 24 reads as a full party burst without crossing into
   *  confetti shower. */
  count?: number
}

// A radial burst from a single origin. Party-leaning: center flash, double
// shockwave, circles mixed with rotating squares, broader palette
// (winner + brand teal + white + warm gold + cool green).
// Loops continuously (center flash → shockwave 1 → shockwave 2 → particles
// → pause → repeat) for the lifetime of the modal, so the celebration
// keeps going until the user closes the dialog. The `key={winner.id}` on
// the Firework in the parent re-mounts it for each new winner, restarting
// the loop from the top.
//
// Renders as `position: absolute` from a 0×0 marker centered on the parent
// (parent must be `position: relative`). Particles live inside that marker
// and translate outward with `x` / `y`. `pointer-events: none` so the burst
// never blocks clicks on whatever sits beneath it.
//
// Reduced motion: render nothing. The visual cue belongs to the avatar's
// scale-in and the live-region announcement, both of which fire regardless.
const Firework = ({ color, accent, count = 24 }: FireworkProps) => {
  const reduce = useReducedMotion()
  if (reduce) return null

  // Four depths so the ring layers instead of reading as a perfect mandala.
  const distances = [60, 80, 100, 120]
  // Broader palette for a party feel: winner color, brand teal, white,
  // warm gold, cool green. More variety = more festive without going
  // rainbow.
  const palette = [color, accent, '#ffffff', color, '#f59e0b', '#10b981']
  // Pause between bursts so the loop reads as "burst → breathe → burst"
  // rather than a continuous stream. The particles fade out at the end of
  // each cycle, so the pause is invisible — they just reset at the origin
  // and launch again.
  const repeatDelay = 0.6

  return (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: 0,
        height: 0,
        pointerEvents: 'none',
      }}
    >
      {/* Center flash: a bright white circle that pops at the origin
          before the particles take over. Adds the "impact" beat. */}
      <motion.span
        initial={{ scale: 0, opacity: 0.9 }}
        animate={{ scale: 2.4, opacity: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], repeat: Infinity, repeatDelay }}
        style={{
          position: 'absolute',
          top: -25,
          left: -25,
          width: 50,
          height: 50,
          borderRadius: '50%',
          background: '#ffffff',
          willChange: 'transform, opacity',
        }}
      />

      {/* Shockwave 1: thin ring in brand accent, expands past the avatar. */}
      <motion.span
        initial={{ scale: 0.3, opacity: 0.5 }}
        animate={{ scale: 3, opacity: 0 }}
        transition={{
          duration: 0.7,
          ease: [0.16, 1, 0.3, 1],
          delay: 0.18,
          repeat: Infinity,
          repeatDelay,
        }}
        style={{
          position: 'absolute',
          top: -30,
          left: -30,
          width: 60,
          height: 60,
          borderRadius: '50%',
          border: `1.5px solid ${accent}`,
          boxSizing: 'border-box',
          willChange: 'transform, opacity',
        }}
      />

      {/* Shockwave 2: wider ring in the winner's color, offset timing for
          a layered "double pop" effect. */}
      <motion.span
        initial={{ scale: 0.3, opacity: 0.4 }}
        animate={{ scale: 3.6, opacity: 0 }}
        transition={{
          duration: 0.9,
          ease: [0.16, 1, 0.3, 1],
          delay: 0.32,
          repeat: Infinity,
          repeatDelay,
        }}
        style={{
          position: 'absolute',
          top: -30,
          left: -30,
          width: 60,
          height: 60,
          borderRadius: '50%',
          border: `1.5px solid ${color}`,
          boxSizing: 'border-box',
          willChange: 'transform, opacity',
        }}
      />

      {Array.from({ length: count }, (_, i) => {
        // Slight angular jitter every other particle so the burst doesn't
        // read as a perfect mandala.
        const angle = (i / count) * Math.PI * 2 + (i % 2 ? Math.PI / count : 0)
        const distance = distances[i % distances.length]
        const x = Math.cos(angle) * distance
        const y = Math.sin(angle) * distance
        // Mix circles and small squares for confetti feel. Squares get a
        // full rotation so they tumble.
        const isSquare = i % 5 === 0
        // Size variation: 4-12px, bigger pieces for the front ring.
        const size = [4, 6, 8, 10, 12][i % 5]
        return (
          <motion.span
            key={i}
            initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
            animate={{
              x,
              y,
              scale: [0, 1, 0.4],
              opacity: [1, 1, 0],
              rotate: isSquare ? 180 : 0,
            }}
            transition={{
              duration: 1,
              ease: [0.16, 1, 0.3, 1],
              times: [0, 0.35, 1],
              // Aligns the burst's peak with the AvatarFrame's scale-in
              // (delay 0.12 / duration 0.42) so the celebration "lands"
              // on the same frame the avatar is fully visible.
              delay: 0.18,
              repeat: Infinity,
              repeatDelay,
            }}
            style={{
              position: 'absolute',
              top: -size / 2,
              left: -size / 2,
              width: size,
              height: size,
              borderRadius: isSquare ? '2px' : '50%',
              background: palette[i % palette.length],
              willChange: 'transform, opacity',
            }}
          />
        )
      })}
    </span>
  )
}

export default Firework
