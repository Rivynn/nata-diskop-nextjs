'use client'

// React Imports
import { useState, useEffect } from 'react'

// Next Imports
import Link from 'next/link'

// MUI Imports
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import { useColorScheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'

// Third-party Imports
import classnames from 'classnames'
import { motion } from 'framer-motion'

// Motion Imports
import {
  AmbientGlowBackdrop,
  CINEMATIC_EASE,
  FloatAmbient,
  springSnappy
} from './MotionPrimitives'

// Type Imports
import frontCommonStyles from '@views/front-pages/styles.module.css'
import type { SystemMode } from '@core/types'

// Hook Imports
import { useImageVariant } from '@core/hooks/useImageVariant'
import { useLandingPageCms } from '@/hooks/useLandingPageCms'

// Styles Imports
import styles from './styles.module.css'

const HeroSection = ({ mode }: { mode: SystemMode }) => {
  // States
  const [transform, setTransform] = useState('')

  // CMS Hook
  const { data } = useLandingPageCms()
  const hero = data.hero

  // Vars
  const dashboardImageLight =
    hero.dashboardImageLight || '/images/front-pages/landing-page/hero-dashboard-diskop.png'

  const dashboardImageDark =
    hero.dashboardImageDark || '/images/front-pages/landing-page/hero-dashboard-dark.png'

  const elementsImageLight =
    hero.elementsImageLight || '/images/front-pages/landing-page/hero-elements-diskop.png'

  const elementsImageDark =
    hero.elementsImageDark || '/images/front-pages/landing-page/hero-elements-dark.png'

  const heroSectionBgLight =
    hero.heroBgLight || '/images/front-pages/landing-page/hero-bg-diskop.png'
  const heroSectionBgDark =
    hero.heroBgDark || '/images/front-pages/landing-page/hero-bg-dark.png'

  // Hooks
  const { mode: muiMode } = useColorScheme()
  const dashboardImage = useImageVariant(mode, dashboardImageLight, dashboardImageDark)
  const elementsImage = useImageVariant(mode, elementsImageLight, elementsImageDark)
  const heroSectionBg = useImageVariant(mode, heroSectionBgLight, heroSectionBgDark)

  const _mode = (muiMode === 'system' ? mode : muiMode) || mode
  const isAboveLgScreen = useMediaQuery((theme: Theme) => theme.breakpoints.up('lg'))

  useEffect(() => {
    if (!hero.enableParallax || typeof window === 'undefined') {
      setTransform('')

      return
    }

    const handleMouseMove = (event: MouseEvent) => {
      const rotateX = (window.innerHeight - 2 * event.clientY) / 100
      const rotateY = (window.innerWidth - 2 * event.clientX) / 100

      setTransform(
        `perspective(1200px) rotateX(${rotateX < -40 ? -20 : rotateX}deg) rotateY(${rotateY}deg) scale3d(1,1,1)`
      )
    }

    window.addEventListener('mousemove', handleMouseMove)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
    }
  }, [hero.enableParallax])

  return (
    <section id='home' className='overflow-hidden pbs-[75px] -mbs-[75px] relative'>
      <AmbientGlowBackdrop />
      <img
        src={heroSectionBg}
        alt='hero background'
        className={classnames('bs-[95%] sm:bs-[85%] md:bs-[80%]', styles.heroSectionBg, {
          [styles.bgLight]: _mode === 'light',
          [styles.bgDark]: _mode === 'dark'
        })}
      />

      <div className={classnames('pbs-[88px] overflow-hidden', frontCommonStyles.layoutSpacing)}>
        <div className='md:max-is-[680px] mbs-0 mbe-7 mli-auto text-center relative'>
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: CINEMATIC_EASE }}
          >
            <Typography
              className={classnames(
                'font-extrabold sm:text-[42px] text-3xl mbe-4 leading-[48px]',
                styles.heroText
              )}
            >
              {hero.titleLine1}
              <br />
              <span className='text-primary'>{hero.titleHighlight}</span>
            </Typography>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.14, ease: CINEMATIC_EASE }}
          >
            <Typography className='font-medium max-w-[600px] mli-auto' color='text.primary'>
              {hero.description}
            </Typography>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.26, ease: CINEMATIC_EASE }}
            className='flex mbs-6 items-baseline justify-center relative'
          >
            <div className='flex gap-2 absolute inline-start-[0%] block-start-[41%] max-md:hidden'>
              <Typography className='font-medium'>{hero.helperText}</Typography>

              <FloatAmbient amplitude={4} duration={3.8}>
                <img
                  src='/images/front-pages/landing-page/join-community-arrow.png'
                  alt='arrow'
                  height='48'
                  width='60'
                />
              </FloatAmbient>
            </div>

            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} transition={springSnappy}>
              <Button
                component={Link}
                size='large'
                href={hero.ctaHref || '/trainings'}
                variant='contained'
                color='primary'
                className='shadow-lg'
              >
                {hero.ctaLabel}
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 42, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.85, delay: 0.34, ease: CINEMATIC_EASE }}
        className={classnames('relative text-center', frontCommonStyles.layoutSpacing)}
        style={isAboveLgScreen && transform ? { transform } : undefined}
      >
        <Link href={hero.previewHref || '/pelatihan'} className='block relative'>
          <img
            src={dashboardImage}
            alt='Platform DISKOP'
            className={classnames('mli-auto', styles.heroSecDashboard)}
          />

          <div className={classnames('absolute', styles.heroSectionElements)}>
            <FloatAmbient amplitude={7} duration={6.2}>
              <img
                src={elementsImage}
                alt='Fitur platform DISKOP'
              />
            </FloatAmbient>
          </div>
        </Link>
      </motion.div>
    </section>
  )
}

export default HeroSection
