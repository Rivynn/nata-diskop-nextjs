'use client'

// MUI Imports
import Typography from '@mui/material/Typography'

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
import { useLandingPageCms } from '@/hooks/useLandingPageCms'

// Type Imports
import frontCommonStyles from '@views/front-pages/styles.module.css'

// Styles Imports
import styles from './styles.module.css'

const TrustSection = () => {
  const { data } = useLandingPageCms()
  const trust = data.trust

  return (
    <section id='trust' className='relative overflow-hidden'>
      <div className={classnames(frontCommonStyles.layoutSpacing, 'pbe-16 sm:pbe-20')}>
        <MotionReveal className='text-center mbe-10'>
          <Typography variant='h4' className='font-bold mbe-3' color='text.primary'>
            {trust.heading}
          </Typography>

          <Typography color='text.secondary' className='max-w-[720px] mli-auto'>
            {trust.subheading}
          </Typography>
        </MotionReveal>

        <MotionStagger
          stagger={0.09}
          className={classnames(styles.trustGrid, 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4')}
        >
          {trust.items.map((item, index) => (
            <MotionStaggerItem
              key={`${item.title}-${index}`}
              className={classnames(styles.trustItem, 'flex flex-col items-center text-center p-6')}
            >
              <motion.div
                whileHover={{ scale: 1.12, rotate: 4 }}
                transition={springSnappy}
                className={styles.trustIcon}
              >
                <i className={classnames(item.icon, 'text-[28px]')} />
              </motion.div>

              <Typography variant='h6' className='font-semibold mbe-2' color='text.primary'>
                {item.title}
              </Typography>

              <Typography variant='body2' color='text.secondary' className='max-w-[250px] leading-6'>
                {item.description}
              </Typography>
            </MotionStaggerItem>
          ))}
        </MotionStagger>
      </div>
    </section>
  )
}

export default TrustSection
