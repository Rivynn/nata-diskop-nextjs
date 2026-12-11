'use client'

// React Imports
import { useEffect, useMemo, useRef, useState } from 'react'

// MUI Imports
import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'

// Third-party Imports
import { useKeenSlider } from 'keen-slider/react'
import classnames from 'classnames'
import { motion } from 'framer-motion'

// Motion Imports
import { MotionReveal, springSnappy } from './MotionPrimitives'

// Component Imports
import CustomIconButton from '@core/components/mui/IconButton'
import CustomAvatar from '@core/components/mui/Avatar'

// Styled Component Imports
import AppKeenSlider from '@/libs/styles/AppKeenSlider'

// Hook Imports
import { useIntersection } from '@/hooks/useIntersection'
import { useLandingPageCms } from '@/hooks/useLandingPageCms'
import { usePromotionTrainings } from '@/hooks/usePromotionTrainings'

// Types Imports
import type { PromotionTrainingPublicItem } from './defaultLandingData'

// Styles Imports
import frontCommonStyles from '@views/front-pages/styles.module.css'
import styles from './styles.module.css'

type PromotionCardViewModel = {
  id: string
  slug: string
  title: string
  category: string
  dateLabel: string
  timeLabel: string
  description: string
  trainerName: string
  trainerAvatar: string | null
  organizer: string
  image: string | null
  registrationLabel: string
  ctaLabel: string | null
  isOpen: boolean
  isComingSoon: boolean
}

function getPerViewByWidth(width: number): number {
  if (width <= 600) return 1
  if (width <= 900) return 2
  if (width <= 1200) return 3

  return 4
}

function formatDateWita(isoDate: string | null): string {
  if (!isoDate) return 'Jadwal menyusul'

  const parsed = new Date(isoDate)

  if (Number.isNaN(parsed.getTime())) return 'Jadwal menyusul'

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Makassar'
  }).format(parsed)
}

function formatTimeWita(startIso: string | null, endIso: string | null): string {
  if (!startIso) return 'WITA'

  const start = new Date(startIso)

  if (Number.isNaN(start.getTime())) return 'WITA'

  const fmt = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Makassar'
  })

  const startStr = fmt.format(start).replace(':', '.')

  if (!endIso) return `${startStr} WITA`

  const end = new Date(endIso)

  if (Number.isNaN(end.getTime())) return `${startStr} WITA`

  const endStr = fmt.format(end).replace(':', '.')

  return `${startStr}–${endStr} WITA`
}

function mapDbToCard(item: PromotionTrainingPublicItem): PromotionCardViewModel {
  const isExplicitComingSoon = item.showcaseStatus === 'COMING_SOON'
  const isExplicitOpen = item.showcaseStatus === 'OPEN'
  const isOpen = isExplicitComingSoon
    ? false
    : isExplicitOpen
      ? true
      : item.status === 'OPEN' && item.registrationOpen
  const isComingSoon = isExplicitComingSoon || !isOpen
  const rawImage = (item.bannerUrl || item.coverUrl || '').trim()

  const effectiveDate = isComingSoon && item.comingSoonReleaseAt ? item.comingSoonReleaseAt : item.startDate
  const dateLabel = isComingSoon && item.comingSoonReleaseAt
    ? `Rilis ${formatDateWita(item.comingSoonReleaseAt)}`
    : formatDateWita(effectiveDate)

  const defaultBadge = isOpen ? 'Pendaftaran Dibuka' : 'Segera Hadir'

  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    category: item.category?.name ?? 'Pelatihan',
    dateLabel,
    timeLabel: isComingSoon && item.comingSoonReleaseAt
      ? 'Segera Dibuka'
      : formatTimeWita(item.startDate, item.endDate),
    description: item.promotionDescription || item.bannerDescription || item.shortDescription,
    trainerName:
      item.trainerName ||
      (item.batchLabel ? `Angkatan ${item.batchLabel}` : 'Instruktur Tersertifikasi'),
    trainerAvatar: item.trainerAvatar || null,
    organizer: 'DISKOP Kota Banjarbaru',
    image: rawImage || null,
    registrationLabel: item.promoBadge?.trim() || defaultBadge,
    ctaLabel: item.ctaLabel?.trim() || null,
    isOpen,
    isComingSoon
  }
}

const PromotionSection = () => {
  // Refs
  const skipIntersection = useRef(true)
  const ref = useRef<null | HTMLDivElement>(null)

  // State jumlah slide terlihat sesuai ukuran layar
  const [perView, setPerView] = useState<number>(4)

  // Hooks
  const { updateIntersections } = useIntersection()
  const { data } = useLandingPageCms()
  const { trainings: dbTrainings } = usePromotionTrainings()
  const promotion = data.promotion

  useEffect(() => {
    const updatePerView = () => {
      setPerView(getPerViewByWidth(window.innerWidth))
    }

    updatePerView()
    window.addEventListener('resize', updatePerView)

    return () => window.removeEventListener('resize', updatePerView)
  }, [])

  const trainings = useMemo<PromotionCardViewModel[]>(() => {
    return dbTrainings.map(mapDbToCard)
  }, [dbTrainings])

  const canSlide = trainings.length > perView
  const canSlideRef = useRef<boolean>(canSlide)

  canSlideRef.current = canSlide

  const [sliderRef, instanceRef] = useKeenSlider<HTMLDivElement>(
    {
      loop: canSlide,
      drag: canSlide,
      mode: 'snap',
      rubberband: canSlide,
      slides: {
        perView: 4,
        spacing: 16
      },
      breakpoints: {
        '(max-width: 1200px)': {
          slides: {
            perView: 3,
            spacing: 16
          }
        },
        '(max-width: 900px)': {
          slides: {
            perView: 2,
            spacing: 14
          }
        },
        '(max-width: 600px)': {
          slides: {
            perView: 1,
            spacing: 14,
            origin: 'center'
          }
        }
      }
    },
    [
      slider => {
        let timeout: ReturnType<typeof setTimeout>
        let mouseOver = false

        const clearNextTimeout = () => {
          clearTimeout(timeout)
        }

        const nextTimeout = () => {
          clearTimeout(timeout)

          if (mouseOver || !promotion.autoplay || !canSlideRef.current) return

          timeout = setTimeout(() => {
            slider.next()
          }, 5000)
        }

        slider.on('created', () => {
          slider.container.addEventListener('mouseenter', () => {
            mouseOver = true
            clearNextTimeout()
          })

          slider.container.addEventListener('mouseleave', () => {
            mouseOver = false
            nextTimeout()
          })

          nextTimeout()
        })

        slider.on('dragStarted', clearNextTimeout)
        slider.on('animationEnded', nextTimeout)
        slider.on('updated', nextTimeout)
      }
    ]
  )

  useEffect(() => {
    instanceRef.current?.update()
  }, [trainings.length, canSlide, instanceRef])

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (skipIntersection.current) {
          skipIntersection.current = false

          return
        }

        updateIntersections({
          [entry.target.id]: entry.isIntersecting
        })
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
    <section
      id='promotion'
      ref={ref}
      className={classnames(
        'flex flex-col gap-10 plb-[100px] bg-backgroundDefault',
        styles.sectionStartRadius
      )}
    >
      <div className={classnames('flex flex-col gap-10 is-full', frontCommonStyles.layoutSpacing)}>
        {/* Section Heading */}
        <MotionReveal className='flex flex-col items-center justify-center text-center'>
          <Chip label={promotion.badge} variant='tonal' color='primary' size='small' className='mbe-4' />

          <Typography color='text.primary' variant='h4'>
            <span className='relative z-[1] font-extrabold'>
              {promotion.headingHighlight}
              <img
                src='/images/front-pages/landing-page/bg-shape.png'
                alt='bg-shape'
                className='absolute block-end-0 z-[-1] bs-[40%] is-[132%] inline-start-[-8%] block-start-[17px]'
              />
            </span>{' '}
            {promotion.headingSuffix}
          </Typography>

          <Typography color='text.secondary' className='max-is-[680px] mbs-2'>
            {promotion.subheading}
          </Typography>
        </MotionReveal>

        {/* Carousel (kosong jika tidak ada data di DB) */}
        {trainings.length > 0 && (
          <MotionReveal y={34} delay={0.1} className={styles.carouselWrapper}>
            {/* Previous (hanya tampil jika bisa di-scroll) */}
            {canSlide && (
              <div className={styles.carouselArrowLeft}>
                <CustomIconButton
                  color='primary'
                  variant='tonal'
                  onClick={() => instanceRef.current?.prev()}
                  aria-label='Pelatihan sebelumnya'
                  className={styles.navButton}
                >
                  <i className='tabler-chevron-left' />
                </CustomIconButton>
              </div>
            )}

            {/* Slider */}
            <div className={styles.sliderContainer}>
              <AppKeenSlider>
                <div ref={sliderRef} className='keen-slider'>
                  {trainings.map(training => (
                    <div key={training.id} className='keen-slider__slide flex p-1'>
                      <Card
                        elevation={0}
                        className={classnames('flex flex-col is-full overflow-hidden', styles.trainingCard)}
                      >
                        {/* Training Image */}
                        <div className={styles.imageWrapper}>
                          {training.image ? (
                            <img src={training.image} alt={training.title} className={styles.trainingImage} />
                          ) : (
                            <div className={styles.imageFallback}>
                              <div className={styles.fallbackPattern} />

                              <div className={styles.fallbackIcon}>
                                <i className='tabler-book-2' />
                              </div>

                              <Typography variant='body2' color='text.secondary' className='font-medium'>
                                {training.category}
                              </Typography>
                            </div>
                          )}

                          {/* Registration Status */}
                          <Chip
                            size='small'
                            label={training.registrationLabel}
                            color={training.isOpen ? 'success' : 'warning'}
                            variant='filled'
                            className={styles.status}
                          />

                          {/* Category */}
                          <Chip
                            size='small'
                            label={training.category}
                            color='primary'
                            variant='filled'
                            className={styles.category}
                          />
                        </div>

                        {/* Content */}
                        <CardContent className='flex flex-col gap-3 p-5 grow'>
                          {/* Date & Time */}
                          <div className='flex items-center gap-3'>
                            <div className='flex items-center gap-1.5'>
                              <i className='tabler-calendar-event text-[16px] text-textSecondary' />

                              <Typography variant='caption' color='text.secondary'>
                                {training.dateLabel}
                              </Typography>
                            </div>

                            <span className='text-divider'>•</span>

                            <div className='flex items-center gap-1.5 min-is-0'>
                              <i className='tabler-clock text-[16px] text-textSecondary' />

                              <Typography variant='caption' color='text.secondary' className='truncate'>
                                {training.timeLabel}
                              </Typography>
                            </div>
                          </div>

                          {/* Title */}
                          <Typography
                            variant='h6'
                            color='text.primary'
                            className='font-semibold line-clamp-2 min-bs-[48px]'
                          >
                            {training.title}
                          </Typography>

                          {/* Description */}
                          <Typography variant='body2' color='text.secondary' className='line-clamp-2 min-bs-[40px]'>
                            {training.description}
                          </Typography>

                          {/* Trainer / Batch */}
                          <div className='flex items-center gap-2'>
                            <CustomAvatar size={30} src={training.trainerAvatar ?? undefined} alt={training.trainerName}>
                              <i className='tabler-user text-[15px]' />
                            </CustomAvatar>

                            <div className='min-is-0'>
                              <Typography variant='caption' color='text.primary' className='font-medium truncate block'>
                                {training.trainerName}
                              </Typography>

                              <Typography variant='caption' color='text.secondary' className='truncate block'>
                                Pelatih
                              </Typography>
                            </div>
                          </div>

                          {/* Organizer */}
                          <div className='flex items-center gap-2'>
                            <div className='flex items-center justify-center bs-[30px] is-[30px] rounded bg-primary/10 text-primary'>
                              <i className='tabler-building-community text-[16px]' />
                            </div>

                            <div className='min-is-0'>
                              <Typography variant='caption' color='text.secondary'>
                                Diselenggarakan oleh
                              </Typography>

                              <Typography variant='caption' color='text.primary' className='font-medium truncate block'>
                                {training.organizer}
                              </Typography>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className='flex flex-col gap-2 is-full mbs-1'>
                            <Button
                              href={`/trainings/${training.slug}`}
                              variant='outlined'
                              color='primary'
                              size='small'
                              fullWidth
                              endIcon={<i className='tabler-arrow-up-right' />}
                            >
                              Lihat Pelatihan
                            </Button>

                            <Button
                              href={
                                training.isOpen
                                  ? `/trainings/${training.slug}/register`
                                  : `/trainings/${training.slug}`
                              }
                              variant={training.isOpen ? 'contained' : 'tonal'}
                              color={training.isOpen ? 'primary' : 'warning'}
                              size='small'
                              fullWidth
                              endIcon={
                                <i
                                  className={
                                    training.isOpen ? 'tabler-user-plus' : 'tabler-bell-ringing'
                                  }
                                />
                              }
                            >
                              {training.ctaLabel ||
                                (training.isOpen ? 'Daftar Sekarang' : 'Info & Jadwal Rilis')}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  ))}
                </div>
              </AppKeenSlider>
            </div>

            {/* Next (hanya tampil jika bisa di-scroll) */}
            {canSlide && (
              <div className={styles.carouselArrowRight}>
                <CustomIconButton
                  color='primary'
                  variant='tonal'
                  onClick={() => instanceRef.current?.next()}
                  aria-label='Pelatihan berikutnya'
                  className={styles.navButton}
                >
                  <i className='tabler-chevron-right' />
                </CustomIconButton>
              </div>
            )}
          </MotionReveal>
        )}

        {/* View All */}
        <MotionReveal delay={0.14} className='flex justify-center'>
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} transition={springSnappy}>
            <Button
              href={promotion.viewAllHref || '/trainings'}
              variant='contained'
              color='primary'
              endIcon={<i className='tabler-arrow-up-right' />}
              className={styles.viewAllButton}
            >
              {promotion.viewAllLabel}
            </Button>
          </motion.div>
        </MotionReveal>
      </div>
    </section>
  )
}

export default PromotionSection
