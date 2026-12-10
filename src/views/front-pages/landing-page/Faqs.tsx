'use client'

// React Imports
import { useEffect, useRef } from 'react'

// MUI Imports
import Typography from '@mui/material/Typography'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import Grid from '@mui/material/Grid2'
import Chip from '@mui/material/Chip'

// Third-party Imports
import classnames from 'classnames'

// Motion Imports
import {
  FloatAmbient,
  MotionReveal,
  MotionStagger,
  MotionStaggerItem
} from './MotionPrimitives'

// Hook Imports
import { useIntersection } from '@/hooks/useIntersection'
import { useLandingPageCms } from '@/hooks/useLandingPageCms'

// Styles Imports
import frontCommonStyles from '@views/front-pages/styles.module.css'
import styles from './styles.module.css'

const Faqs = () => {
  // Refs
  const skipIntersection = useRef(true)
  const ref = useRef<null | HTMLDivElement>(null)

  // Hooks
  const { updateIntersections } = useIntersection()
  const { data } = useLandingPageCms()
  const faqs = data.faqs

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

    return () => observer.disconnect()

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section
      id='faq'
      ref={ref}
      className={classnames('plb-[100px] bg-backgroundDefault', styles.sectionStartRadius)}
    >
      <div className={classnames('flex flex-col gap-16', frontCommonStyles.layoutSpacing)}>
        <MotionReveal className='flex flex-col gap-y-4 items-center justify-center'>
          <Chip size='small' variant='tonal' color='primary' label={faqs.badge} />

          <div className='flex flex-col items-center gap-y-1 justify-center flex-wrap'>
            <div className='flex items-center gap-x-2'>
              <Typography color='text.primary' variant='h4'>
                {faqs.headingPrefix ? `${faqs.headingPrefix} ` : ''}
                <span className='relative z-[1] font-extrabold'>
                  <img
                    src='/images/front-pages/landing-page/bg-shape.png'
                    alt='bg-shape'
                    className='absolute block-end-0 z-[1] bs-[40%] is-[132%] -inline-start-[8%] block-start-[17px]'
                  />{' '}
                  {faqs.headingHighlight}
                </span>
              </Typography>
            </div>

            <Typography className='text-center'>{faqs.subheading}</Typography>
          </div>
        </MotionReveal>

        <div>
          <Grid container spacing={6}>
            <Grid size={{ xs: 12, lg: 5 }} className='text-center'>
              <MotionReveal y={28}>
                <FloatAmbient amplitude={9} duration={6.4}>
                  <img
                    src={faqs.illustrationImage || '/images/front-pages/landing-page/illustration-faq-diskop.png'}
                    alt='Peserta menggunakan platform DISKOP'
                    className='is-[100%] max-is-[520px]'
                  />
                </FloatAmbient>
              </MotionReveal>
            </Grid>

            <Grid size={{ xs: 12, lg: 7 }}>
              <MotionStagger stagger={0.07}>
                {faqs.items.map((item, index) => (
                  <MotionStaggerItem key={item.id || `faq-${index}`} hoverLift={false}>
                    <Accordion defaultExpanded={Boolean(item.active)}>
                      <AccordionSummary
                        aria-controls={`${item.id || `panel-${index}`}-content`}
                        id={`${item.id || `panel-${index}`}-header`}
                        className='font-medium'
                        color='text.primary'
                      >
                        {item.question}
                      </AccordionSummary>

                      <AccordionDetails className='text-textSecondary'>{item.answer}</AccordionDetails>
                    </Accordion>
                  </MotionStaggerItem>
                ))}
              </MotionStagger>
            </Grid>
          </Grid>
        </div>
      </div>
    </section>
  )
}

export default Faqs
