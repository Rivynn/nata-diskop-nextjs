'use client'

// React Imports
import { useEffect, useRef } from 'react'

// MUI Imports
import Typography from '@mui/material/Typography'
import Grid from '@mui/material/Grid2'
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
import Paper from '@assets/svg/front-pages/landing-page/Paper'
import Check from '@assets/svg/front-pages/landing-page/Check'
import User from '@assets/svg/front-pages/landing-page/User'
import LaptopCharging from '@assets/svg/front-pages/landing-page/LaptopCharging'
import Rocket from '@assets/svg/front-pages/landing-page/Rocket'
import Document from '@assets/svg/front-pages/landing-page/Document'

// Styles Imports
import frontCommonStyles from '@views/front-pages/styles.module.css'
import type { FeaturedTrainingItemCms } from './defaultLandingData'

const renderTrainingIcon = (iconKey: FeaturedTrainingItemCms['iconKey']) => {
  const color = 'var(--mui-palette-primary-main)'

  switch (iconKey) {
    case 'laptop':
      return <LaptopCharging color={color} />
    case 'rocket':
      return <Rocket color={color} />
    case 'paper':
      return <Paper color={color} />
    case 'check':
      return <Check color={color} />
    case 'user':
      return <User color={color} />
    case 'document':
    default:
      return <Document color={color} />
  }
}

const FeaturedTraining = () => {
  // Refs
  const skipIntersection = useRef(true)
  const ref = useRef<null | HTMLDivElement>(null)

  // Hooks
  const { updateIntersections } = useIntersection()
  const { data } = useLandingPageCms()
  const featured = data.featuredTraining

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

    ref.current && observer.observe(ref.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section id='featured-training' ref={ref} className='bg-backgroundPaper'>
      <div className={classnames('flex flex-col gap-12 pbs-12 pbe-[100px]', frontCommonStyles.layoutSpacing)}>
        <MotionReveal className='flex flex-col gap-y-4 items-center justify-center'>
          <Chip
            size='small'
            variant='tonal'
            color='primary'
            label={featured.badge}
          />

          <div className='flex flex-col items-center gap-y-1 justify-center flex-wrap'>
            <div className='flex items-center gap-x-2'>
              <Typography color='text.primary' variant='h4' className='text-center'>
                {featured.headingPrefix ? `${featured.headingPrefix} ` : ''}
                <span className='relative z-[1] font-extrabold'>
                  {featured.headingHighlight}
                  <img
                    src='/images/front-pages/landing-page/bg-shape.png'
                    alt='bg-shape'
                    className='absolute block-end-0 z-[1] bs-[40%] is-[125%] sm:is-[132%] -inline-start-[13%] sm:inline-start-[-19%] block-start-[17px]'
                  />
                </span>{' '}
                {featured.headingSuffix}
              </Typography>
            </div>

            <Typography className='text-center'>
              {featured.subheading}
            </Typography>
          </div>
        </MotionReveal>

        <MotionStagger stagger={0.08}>
          <Grid container spacing={6}>
            {featured.items.map((item, index) => (
              <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={`${item.title}-${index}`}>
                <MotionStaggerItem className='flex flex-col gap-2 justify-center items-center rounded-2xl p-4 transition-colors hover:bg-actionHover/40'>
                  <motion.div
                    whileHover={{ scale: 1.1, rotate: -3 }}
                    transition={springSnappy}
                  >
                    {renderTrainingIcon(item.iconKey)}
                  </motion.div>

                  <Typography className='mbs-2' variant='h5'>
                    {item.title}
                  </Typography>

                  <Typography className='max-is-[364px] text-center'>
                    {item.description}
                  </Typography>
                </MotionStaggerItem>
              </Grid>
            ))}
          </Grid>
        </MotionStagger>
      </div>
    </section>
  )
}

export default FeaturedTraining
