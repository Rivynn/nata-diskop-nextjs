'use client'

// MUI Imports
import Typography from '@mui/material/Typography'
import Grid from '@mui/material/Grid2'

// Hook Imports
import { useLandingPageCms } from '@/hooks/useLandingPageCms'
import {
  AnimatedStatValue,
  MotionStagger,
  MotionStaggerItem
} from './MotionPrimitives'

// SVG Imports
import Check from '@assets/svg/front-pages/landing-page/Check'
import User from '@assets/svg/front-pages/landing-page/User'
import LaptopCharging from '@assets/svg/front-pages/landing-page/LaptopCharging'
import Certificate from '@assets/svg/front-pages/landing-page/Certificate'

// Styles Imports
import frontCommonStyles from '@views/front-pages/styles.module.css'
import type { PlatformStatItemCms } from './defaultLandingData'

const getStatVisuals = (iconKey: PlatformStatItemCms['iconKey'], tone: PlatformStatItemCms['tone']) => {
  const paletteMap: Record<PlatformStatItemCms['tone'], { main: string; border: string }> = {
    primary: {
      main: 'var(--mui-palette-primary-main)',
      border: 'var(--mui-palette-primary-darkerOpacity)'
    },
    success: {
      main: 'var(--mui-palette-success-main)',
      border: 'var(--mui-palette-success-darkerOpacity)'
    },
    info: {
      main: 'var(--mui-palette-info-main)',
      border: 'var(--mui-palette-info-darkerOpacity)'
    },
    warning: {
      main: 'var(--mui-palette-warning-main)',
      border: 'var(--mui-palette-warning-darkerOpacity)'
    }
  }

  const chosen = paletteMap[tone] ?? paletteMap.primary

  const icon = (() => {
    switch (iconKey) {
      case 'laptop':
        return <LaptopCharging color={chosen.main} />
      case 'certificate':
        return <Certificate color={chosen.main} />
      case 'check':
        return <Check color={chosen.main} />
      case 'user':
      default:
        return <User color={chosen.main} />
    }
  })()

  return { icon, borderColor: chosen.border }
}

const PlatformStats = () => {
  const { data } = useLandingPageCms()
  const stats = data.platformStats.items

  return (
    <section className='plb-[84px] bg-backgroundPaper'>
      <div className={frontCommonStyles.layoutSpacing}>
        <MotionStagger stagger={0.1}>
          <Grid container spacing={6}>
            {stats.map((stat, index) => {
              const { icon, borderColor } = getStatVisuals(stat.iconKey, stat.tone)

              return (
                <Grid key={`${stat.title}-${index}`} size={{ xs: 12, sm: 6, md: 3 }}>
                  <MotionStaggerItem>
                    <div
                      className='flex flex-col items-center justify-center gap-y-4 border p-6 rounded-xl shadow-xs transition-shadow hover:shadow-md'
                      style={{ borderColor }}
                    >
                      {icon}

                      <div className='text-center'>
                        <Typography variant='h3' className='font-bold'>
                          <AnimatedStatValue value={stat.value} />
                        </Typography>

                        <Typography className='font-medium'>
                          {stat.title}
                        </Typography>
                      </div>
                    </div>
                  </MotionStaggerItem>
                </Grid>
              )
            })}
          </Grid>
        </MotionStagger>
      </div>
    </section>
  )
}

export default PlatformStats
