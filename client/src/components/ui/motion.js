/* Shared framer-motion presets so every list and section animates the same way.
   <MotionConfig reducedMotion="user"> in main.jsx turns these off for people who
   ask their OS for less motion. */
export const EASE = [0.22, 1, 0.36, 1]

export const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.03 } },
}

export const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
}

export const fadeIn = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.35, ease: EASE } },
}
