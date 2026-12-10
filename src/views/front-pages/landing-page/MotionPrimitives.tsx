'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

import {
  motion,
  useInView,
  useScroll,
  useSpring,
  type Transition,
  type Variants
} from 'framer-motion'

export const CINEMATIC_EASE: [number, number, number, number] = [
  0.22, 1, 0.36, 1
]

export const VIEWPORT_CONFIG = {
  once: true,
  amount: 0.16
} as const

export const springSnappy: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 26
}

export const ScrollProgressBar = () => {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 24,
    restDelta: 0.001
  })

  return (
    <motion.div
      aria-hidden='true'
      style={{
        scaleX,
        transformOrigin: '0% 50%',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 3,
        zIndex: 1300,
        background:
          'linear-gradient(90deg, var(--mui-palette-primary-main) 0%, #00CFE8 50%, #FF9F43 100%)',
        boxShadow: '0 0 12px rgba(115, 103, 240, 0.45)'
      }}
    />
  )
}

type MotionRevealProps = {
  children: ReactNode
  delay?: number
  y?: number
  scale?: number
  duration?: number
  className?: string
}

export const MotionReveal = ({
  children,
  delay = 0,
  y = 28,
  scale = 0.98,
  duration = 0.65,
  className
}: MotionRevealProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y, scale }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={VIEWPORT_CONFIG}
      transition={{ duration, delay, ease: CINEMATIC_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: (stagger = 0.09) => ({
    opacity: 1,
    transition: {
      staggerChildren: stagger,
      delayChildren: 0.06
    }
  })
}

const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.55,
      ease: CINEMATIC_EASE
    }
  }
}

export const MotionStagger = ({
  children,
  stagger = 0.09,
  className
}: {
  children: ReactNode
  stagger?: number
  className?: string
}) => {
  return (
    <motion.div
      variants={staggerContainerVariants}
      custom={stagger}
      initial='hidden'
      whileInView='visible'
      viewport={VIEWPORT_CONFIG}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export const MotionStaggerItem = ({
  children,
  className,
  hoverLift = true
}: {
  children: ReactNode
  className?: string
  hoverLift?: boolean
}) => {
  return (
    <motion.div
      variants={staggerItemVariants}
      whileHover={
        hoverLift
          ? {
              y: -6,
              transition: springSnappy
            }
          : undefined
      }
      className={className}
    >
      {children}
    </motion.div>
  )
}

export const FloatAmbient = ({
  children,
  amplitude = 8,
  duration = 5.5,
  delay = 0,
  className
}: {
  children: ReactNode
  amplitude?: number
  duration?: number
  delay?: number
  className?: string
}) => {
  return (
    <motion.div
      animate={{
        y: [-amplitude, amplitude, -amplitude]
      }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: 'easeInOut'
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export const AmbientGlowBackdrop = () => {
  return (
    <div
      aria-hidden='true'
      className='pointer-events-none absolute inset-0 overflow-hidden'
    >
      <motion.div
        animate={{
          x: [0, 36, -18, 0],
          y: [0, -24, 18, 0],
          scale: [1, 1.12, 0.96, 1]
        }}
        transition={{
          duration: 14,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
        style={{
          position: 'absolute',
          top: '-8%',
          left: '12%',
          width: 420,
          height: 420,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(115, 103, 240, 0.16) 0%, rgba(115, 103, 240, 0) 70%)',
          filter: 'blur(24px)'
        }}
      />
      <motion.div
        animate={{
          x: [0, -40, 22, 0],
          y: [0, 26, -20, 0],
          scale: [1, 0.94, 1.1, 1]
        }}
        transition={{
          duration: 17,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
        style={{
          position: 'absolute',
          top: '18%',
          right: '8%',
          width: 380,
          height: 380,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(0, 207, 232, 0.14) 0%, rgba(0, 207, 232, 0) 70%)',
          filter: 'blur(24px)'
        }}
      />
    </div>
  )
}

export const AnimatedStatValue = ({ value }: { value: string }) => {
  const ref = useRef<HTMLSpanElement | null>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    if (!inView) return

    const match = value.match(/^([^\d]*)([\d.,]+)(.*)$/)
    if (!match) {
      setDisplay(value)
      return
    }

    const prefix = match[1] ?? ''
    const rawNum = match[2] ?? ''
    const suffix = match[3] ?? ''
    const hasDotThousand =
      rawNum.includes('.') && rawNum.split('.').pop()?.length === 3
    const numericTarget = Number(rawNum.replace(/\./g, '').replace(',', '.'))

    if (!Number.isFinite(numericTarget) || numericTarget <= 0) {
      setDisplay(value)
      return
    }

    const durationMs = 1100
    const startTime = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = Math.round(numericTarget * eased)
      const formatted = hasDotThousand
        ? new Intl.NumberFormat('id-ID').format(current)
        : String(current)

      setDisplay(`${prefix}${formatted}${suffix}`)

      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        setDisplay(value)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [inView, value])

  return <span ref={ref}>{display}</span>
}
