'use client'

// React Imports
import { useEffect, useRef } from 'react'

// MUI Imports
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'

// Third-party Imports
import classnames from 'classnames'
import { motion } from 'framer-motion'

// Motion Imports
import {
  MotionReveal,
  MotionStagger,
  MotionStaggerItem,
  springSnappy
} from './MotionPrimitives'

// Hook Imports
import { useIntersection } from '@/hooks/useIntersection'
import { useLandingPageCms } from '@/hooks/useLandingPageCms'

// SVG Imports
import Search from '@assets/svg/front-pages/landing-page/Search'
import User from '@assets/svg/front-pages/landing-page/User'
import Book from '@assets/svg/front-pages/landing-page/Book'
import Check from '@assets/svg/front-pages/landing-page/Check'
import Certificate from '@assets/svg/front-pages/landing-page/Certificate'

// Styles Imports
import frontCommonStyles from '@views/front-pages/styles.module.css'
import styles from './styles.module.css'
import type { HowItWorksStepCms } from './defaultLandingData'

const renderStepIcon = (iconKey: HowItWorksStepCms['iconKey']) => {
  const color = 'var(--mui-palette-primary-main)'

  switch (iconKey) {
    case 'user':
      return <User color={color} />
    case 'book':
      return <Book color={color} />
    case 'check':
      return <Check color={color} />
    case 'certificate':
      return <Certificate color={color} />
    case 'search':
    default:
      return <Search color={color} />
  }
}

const HowItWorks = () => {
  // Refs
  const skipIntersection = useRef(true)
  const ref = useRef<null | HTMLDivElement>(null)

  // Hooks
  const { updateIntersections } = useIntersection()
  const { data } = useLandingPageCms()
  const howItWorks = data.howItWorks

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (skipIntersection.current) {
          skipIntersection.current = false

          return
        }

        updateIntersections({ [entry.target.id]: entry.isIntersecting })
      },
      { threshold: 0.35 }
    )

    if (ref.current) {
      observer.observe(ref.current)
    }

    return () => observer.disconnect()

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section id='how-it-works' ref={ref} className='bg-backgroundPaper'>
      <div className={classnames('flex flex-col gap-12 pbs-12 pbe-[100px]', frontCommonStyles.layoutSpacing)}>
        {/* Heading */}
        <MotionReveal className='flex flex-col gap-y-4 items-center justify-center'>
          <Chip size='small' variant='tonal' color='primary' label={howItWorks.badge} />

          <div className='flex flex-col items-center gap-y-1 justify-center'>
            <Typography color='text.primary' variant='h4' className='text-center px-2'>
              <span className='relative z-[1] font-extrabold inline-block'>
                {howItWorks.headingHighlight}
                <img
                  src='/images/front-pages/landing-page/bg-shape.png'
                  alt='bg-shape'
                  className='absolute block-end-0 z-[1] bs-[40%] is-[105%] sm:is-[132%] inline-start-[-2.5%] sm:inline-start-[-19%] block-start-[17px] pointer-events-none'
                />
              </span>{' '}
              {howItWorks.headingSuffix}
            </Typography>

            <Typography color='text.secondary' className='text-center max-is-[650px]'>
              {howItWorks.subheading}
            </Typography>
          </div>
        </MotionReveal>

        {/* Journey */}
        <MotionStagger stagger={0.12} className={styles.journey}>
          <div className={styles.journeyLine} />

          {howItWorks.steps.map((item, index) => (
            <MotionStaggerItem className={styles.step} key={`${item.number}-${index}`}>
              <div className={styles.stepTop}>
                <span className={styles.number}>{item.number}</span>
                <span className={styles.dot} />
              </div>

              <motion.div
                whileHover={{ scale: 1.12, rotate: -4 }}
                transition={springSnappy}
                className={styles.icon}
              >
                {renderStepIcon(item.iconKey)}
              </motion.div>

              <div className={styles.stepBody}>
                <Typography variant='h6' color='text.primary' className='font-semibold'>
                  {item.title}
                </Typography>

                <Typography variant='body2' color='text.secondary' className={styles.stepDesc}>
                  {item.description}
                </Typography>
              </div>
            </MotionStaggerItem>
          ))}
        </MotionStagger>
      </div>
    </section>
  )
}

export default HowItWorks
