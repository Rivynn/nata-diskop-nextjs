'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import Link from 'next/link'

import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'

import classnames from 'classnames'
import { AnimatePresence, motion, useInView } from 'framer-motion'

import frontCommonStyles from '@views/front-pages/styles.module.css'
import type { PublicAnnouncementItem } from '@/app/api/public/announcements/route'
import { CINEMATIC_EASE, MotionReveal } from '@views/front-pages/landing-page/MotionPrimitives'
import PinnedLyricsBannerStage, { PINNED_MUSIC_ENABLED } from '@views/front-pages/landing-page/PinnedLyricsBannerStage'

const FALLBACK_ANNOUNCEMENTS: PublicAnnouncementItem[] = [
  {
    id: 'fallback-welcome',
    scope: 'GLOBAL',
    category: 'INFO',
    title: 'Portal Resmi Pelatihan & Sertifikasi DISKOP Kota Banjarbaru',
    content:
      'Pantau terus papan pengumuman ini untuk mendapatkan informasi terbaru mengenai jadwal pelatihan, perubahan lokasi kelas, pemeliharaan sistem, serta program kolaborasi mitra resmi.',
    imageUrl: null,
    isPinned: true,
    scheduledAt: null,
    expiresAt: null,
    publishedAt: '2026-12-10T08:00:00+08:00',
    authorName: 'Dinas Koperasi Kota Banjarbaru',
    authorRole: 'Administrator',
    training: null
  },
  {
    id: 'fallback-participant',
    scope: 'CLASS',
    category: 'SCHEDULE_CHANGE',
    title: 'Pengumuman Khusus Kelas Pelatihan Kini Tersedia untuk Peserta',
    content:
      'Peserta yang sudah mendaftar dan disetujui dapat memantau pengumuman spesifik per kelas langsung melalui menu Pengumuman di dashboard peserta.',
    imageUrl: null,
    isPinned: false,
    scheduledAt: null,
    expiresAt: null,
    publishedAt: '2026-12-10T07:30:00+08:00',
    authorName: 'Tim Akademik DISKOP',
    authorRole: 'Pegawai',
    training: null
  }
]

const CATEGORY_CONFIG: Record<
  PublicAnnouncementItem['category'],
  {
    label: string
    icon: string
    color: 'primary' | 'warning' | 'error' | 'info' | 'secondary'
    accent: string
  }
> = {
  INFO: {
    label: 'Informasi Resmi',
    icon: 'tabler-speakerphone',
    color: 'primary',
    accent: '#C084FC'
  },
  SCHEDULE_CHANGE: {
    label: 'Perubahan Jadwal',
    icon: 'tabler-calendar-time',
    color: 'warning',
    accent: '#F59E0B'
  },
  CANCELLATION: {
    label: 'Kelas Dibatalkan',
    icon: 'tabler-calendar-off',
    color: 'error',
    accent: '#E11D48'
  },
  URGENT: {
    label: 'Penting & Mendesak',
    icon: 'tabler-urgent',
    color: 'error',
    accent: '#E11D48'
  },
  SYSTEM: {
    label: 'Sistem & Maintenance',
    icon: 'tabler-tools',
    color: 'info',
    accent: '#38BDF8'
  }
}

// Palet Deep Romantic: crimson rose, velvet plum, warm champagne gold, soft blush
const DEEP_BURST_ANGLES = Array.from({ length: 10 }, (_, i) => (i * 360) / 10)
const DEEP_BURST_COLORS = ['#E11D48', '#F59E0B', '#A855F7', '#FDA4AF']

const DEEP_FIREWORKS = [
  { leftPct: 5, topPct: 16, radius: 56, duration: 5.2, delay: 0.4 },
  { leftPct: 94, topPct: 22, radius: 62, duration: 5.6, delay: 2.4 }
]

const DEEP_ROSE_ORIGINS = [
  { xPct: 0.03, yPct: 0.24, size: 25, duration: 8.2, delay: 0.0 },
  { xPct: 0.95, yPct: 0.3, size: 24, duration: 8.8, delay: 2.8 },
  { xPct: 0.05, yPct: 0.78, size: 24, duration: 8.5, delay: 5.2 }
]

const DeepRoseSvg = ({ size = 25 }: { size?: number }) => (
  <svg width={size} height={size} viewBox='0 0 48 48' fill='none' style={{ display: 'block' }}>
    <circle cx='24' cy='24' r='20' fill='#9F1239' fillOpacity='0.14' />
    <path
      d='M24 7C29 7 32.5 10.8 32.5 15.5C32.5 18.5 31 21.2 28.5 22.8C32.2 23.2 35.5 26 35.5 30C35.5 35.2 31 39.5 24 39.5C17 39.5 12.5 35.2 12.5 30C12.5 26 15.8 23.2 19.5 22.8C17 21.2 15.5 18.5 15.5 15.5C15.5 10.8 19 7 24 7Z'
      fill='#BE123C'
      fillOpacity='0.82'
      stroke='#FECDD3'
      strokeWidth='1.4'
    />
    <path
      d='M24 14.5C27.2 14.5 29.5 16.8 29.5 19.8C29.5 23 27 25.2 24 25.2C21 25.2 18.5 23 18.5 19.8C18.5 16.8 20.8 14.5 24 14.5Z'
      fill='#FB7185'
      fillOpacity='0.85'
    />
    <path
      d='M24 18C25.7 18 27 19.2 27 20.8C27 22.5 25.6 23.7 24 23.7C22.4 23.7 21 22.5 21 20.8C21 19.2 22.3 18 24 18Z'
      fill='#881337'
    />
  </svg>
)

type DeepRosePath = {
  startX: number
  startY: number
  endX: number
  endY: number
  midX: number
  midY: number
  aimAngleDeg: number
  size: number
  duration: number
  delay: number
}

const DeepRomanticVibeLayer = ({
  sectionRef,
  bannerTargetRef,
  hasPinned
}: {
  sectionRef: React.RefObject<HTMLElement | null>
  bannerTargetRef: React.RefObject<HTMLDivElement | null>
  hasPinned: boolean
}) => {
  const [rosePaths, setRosePaths] = useState<DeepRosePath[]>([])

  const updateRosePaths = useCallback(() => {
    const sec = sectionRef.current
    if (!sec) return

    const secRect = sec.getBoundingClientRect()
    const w = sec.clientWidth || secRect.width || 1000
    const h = sec.clientHeight || secRect.height || 650

    let targetX = w * 0.35
    let targetY = h * 0.45

    if (bannerTargetRef.current) {
      const tRect = bannerTargetRef.current.getBoundingClientRect()
      targetX = tRect.left - secRect.left + tRect.width * 0.5
      targetY = tRect.top - secRect.top + tRect.height * 0.5
    }

    setRosePaths(
      DEEP_ROSE_ORIGINS.map(origin => {
        const startX = Math.round(w * origin.xPct)
        const startY = Math.round(h * origin.yPct)
        const midX = Math.round((startX + targetX) * 0.5)
        const midY = Math.round((startY + targetY) * 0.5 - 24)
        const aimAngleDeg = Math.round((Math.atan2(targetY - startY, targetX - startX) * 180) / Math.PI + 90)

        return {
          startX,
          startY,
          endX: Math.round(targetX),
          endY: Math.round(targetY),
          midX,
          midY,
          aimAngleDeg,
          size: origin.size,
          duration: origin.duration,
          delay: origin.delay
        }
      })
    )
  }, [sectionRef, bannerTargetRef])

  useEffect(() => {
    updateRosePaths()
    const t1 = window.setTimeout(updateRosePaths, 200)
    window.addEventListener('resize', updateRosePaths)
    return () => {
      window.clearTimeout(t1)
      window.removeEventListener('resize', updateRosePaths)
    }
  }, [updateRosePaths, hasPinned])

  return (
    <Box
      aria-hidden='true'
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 15,
        pointerEvents: 'none',
        overflow: 'hidden',
        background:
          'radial-gradient(65% 55% at 18% 20%, rgba(190, 18, 60, 0.14) 0%, transparent 72%), radial-gradient(60% 50% at 84% 26%, rgba(126, 34, 206, 0.12) 0%, transparent 72%), radial-gradient(70% 60% at 50% 88%, rgba(180, 83, 9, 0.10) 0%, transparent 75%)'
      }}
    >
      {/* Sisa Vibe Kembang Api Halus di Sudut Luar */}
      {DEEP_FIREWORKS.map((site, sIdx) => (
        <Box
          key={`dfw-${sIdx}`}
          sx={{
            position: 'absolute',
            left: `${site.leftPct}%`,
            top: `${site.topPct}%`,
            width: 0,
            height: 0,
            pointerEvents: 'none'
          }}
        >
          {DEEP_BURST_ANGLES.map((deg, idx) => {
            const rad = (deg * Math.PI) / 180
            const tx = Math.cos(rad) * site.radius
            const ty = Math.sin(rad) * site.radius
            const color = DEEP_BURST_COLORS[(sIdx + idx) % DEEP_BURST_COLORS.length]

            return (
              <motion.div
                key={`dsp-${sIdx}-${idx}`}
                animate={{
                  x: [0, tx * 0.65, tx],
                  y: [0, ty * 0.65, ty + 8],
                  scale: [0, 0.72, 0],
                  opacity: [0, 0.36, 0]
                }}
                transition={{
                  duration: site.duration,
                  delay: site.delay,
                  repeat: Infinity,
                  repeatDelay: 3.2,
                  ease: [0.16, 0.88, 0.32, 1]
                }}
                style={{
                  position: 'absolute',
                  left: -2.5,
                  top: -2.5,
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  backgroundColor: color,
                  boxShadow: `0 0 7px ${color}`
                }}
              />
            )
          })}
        </Box>
      ))}

      {/* Sisa Vibe Bunga Rose Lembut Mengarah ke Banner yang Di-pin */}
      {hasPinned &&
        rosePaths.map((rose, rIdx) => (
          <motion.div
            key={`drose-${rIdx}-${rose.endX}-${rose.endY}`}
            animate={{
              x: [rose.startX, rose.midX, rose.endX],
              y: [rose.startY, rose.midY, rose.endY],
              rotate: [rose.aimAngleDeg - 20, rose.aimAngleDeg + 110, rose.aimAngleDeg + 220],
              scale: [0.6, 0.85, 0.45],
              opacity: [0, 0.48, 0.35, 0]
            }}
            transition={{
              duration: rose.duration,
              delay: rose.delay,
              repeat: Infinity,
              repeatDelay: 2.4,
              ease: 'easeInOut'
            }}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              pointerEvents: 'none',
              filter: 'drop-shadow(0 4px 10px rgba(159, 18, 57, 0.22))'
            }}
          >
            <DeepRoseSvg size={rose.size} />
          </motion.div>
        ))}
    </Box>
  )
}

const formatDateId = (iso?: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Makassar'
  }).format(d)
}

const AUTO_CYCLE_MS = 6500

const AnnouncementsSection = () => {
  const sectionRef = useRef<HTMLElement | null>(null)
  const bannerTargetRef = useRef<HTMLDivElement | null>(null)
  const sectionInView = useInView(sectionRef, { amount: 0.2 })

  const [items, setItems] = useState<PublicAnnouncementItem[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [readingItem, setReadingItem] = useState<PublicAnnouncementItem | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/public/announcements', { cache: 'no-store' })
      .then(res => res.json())
      .then(json => {
        if (!active) return
        if (Array.isArray(json?.data) && json.data.length > 0) {
          setItems(json.data)
        }
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  const displayList = useMemo(() => (items.length > 0 ? items : FALLBACK_ANNOUNCEMENTS), [items])

  const safeIndex = activeIndex % displayList.length
  const activeItem = displayList[safeIndex]
  const activeMeta = CATEGORY_CONFIG[activeItem.category] ?? CATEGORY_CONFIG.INFO
  const showPinnedLyricStage = Boolean(activeItem.isPinned && PINNED_MUSIC_ENABLED)

  useEffect(() => {
    if (displayList.length <= 1 || paused || showPinnedLyricStage) return
    const timer = window.setInterval(() => {
      setActiveIndex(prev => (prev + 1) % displayList.length)
    }, AUTO_CYCLE_MS)
    return () => window.clearInterval(timer)
  }, [displayList.length, paused, showPinnedLyricStage])

  return (
    <section
      id='announcements'
      ref={sectionRef}
      style={{ position: 'relative', overflow: 'hidden' }}
      className='bg-backgroundPaper plb-16'
    >
      {/* Coloring Deep Romantic & Sisa Vibe Lembut */}
      <DeepRomanticVibeLayer
        sectionRef={sectionRef}
        bannerTargetRef={bannerTargetRef}
        hasPinned={Boolean(activeItem.isPinned)}
      />

      <div className={classnames('relative z-20 flex flex-col gap-8', frontCommonStyles.layoutSpacing)}>
        {/* Live Broadcast Ticker Bar */}
        <MotionReveal y={20}>
          <Box
            className='flex items-center overflow-hidden rounded-2xl border border-rose-900/20 bg-backgroundDefault/90 shadow-xs backdrop-blur-sm'
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <Box
              className='flex shrink-0 items-center gap-2 px-4 py-2.5 text-white'
              sx={{
                background: 'linear-gradient(135deg, #881337 0%, #9F1239 55%, #581C87 100%)'
              }}
            >
              <motion.span
                animate={{ scale: [1, 1.25, 1], opacity: [1, 0.6, 1] }}
                transition={{ duration: 2.0, repeat: Infinity }}
                className='inline-block h-2.5 w-2.5 rounded-full bg-amber-300'
              />
              <Typography variant='caption' className='font-bold uppercase tracking-wider text-white'>
                SIARAN TERKINI
              </Typography>
            </Box>

            <Box className='relative flex-1 overflow-hidden py-2'>
              <motion.div
                className='flex w-max items-center gap-10 whitespace-nowrap px-4'
                animate={{ x: ['0%', '-50%'] }}
                transition={{
                  duration: Math.max(18, displayList.length * 9),
                  repeat: Infinity,
                  ease: 'linear'
                }}
              >
                {[...displayList, ...displayList].map((item, idx) => {
                  const meta = CATEGORY_CONFIG[item.category] ?? CATEGORY_CONFIG.INFO
                  return (
                    <button
                      key={`${item.id}-${idx}`}
                      type='button'
                      onClick={() => setReadingItem(item)}
                      className='flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-left transition-opacity hover:opacity-75'
                    >
                      <Chip
                        size='small'
                        variant='tonal'
                        color={meta.color}
                        label={item.scope === 'GLOBAL' ? 'GLOBAL' : item.training?.code || 'KELAS'}
                        className='h-5 text-[11px] font-bold'
                      />
                      <Typography variant='body2' className='font-medium text-textPrimary'>
                        {item.title}
                      </Typography>
                      <span className='text-rose-400/75'>✦</span>
                    </button>
                  )
                })}
              </motion.div>
            </Box>
          </Box>
        </MotionReveal>

        {/* Section Heading */}
        <MotionReveal delay={0.08}>
          <div className='flex flex-col items-center justify-between gap-4 md:flex-row'>
            <div>
              <div className='mb-2 flex items-center gap-2'>
                <Chip
                  size='small'
                  variant='tonal'
                  color='secondary'
                  icon={<i className='tabler-sparkles text-sm' />}
                  label='PAPAN PENGUMUMAN'
                />
                {items.length > 0 && (
                  <Chip size='small' variant='outlined' color='success' label={`${items.length} info aktif`} />
                )}
              </div>
              <Typography variant='h4' className='font-bold'>
                Pengumuman & Informasi{' '}
                <span
                  className='relative z-[1] bg-clip-text font-extrabold text-transparent'
                  style={{
                    backgroundImage: 'linear-gradient(120deg, #9F1239 0%, #7E22CE 55%, #B45309 100%)'
                  }}
                >
                  Terbaru
                </span>
              </Typography>
              <Typography color='text.secondary' className='mt-1 max-w-2xl'>
                Pengumuman penting kelas pelatihan, penyesuaian jadwal, dan siaran pemeliharaan sistem agar peserta
                selalu mendapat pembaruan tepat waktu.
              </Typography>
            </div>

            <div className='flex shrink-0 items-center gap-2'>
              <Button
                component={Link}
                href='/auth/login'
                variant='tonal'
                color='primary'
                endIcon={<i className='tabler-arrow-up-right' />}
              >
                Buka Papan Pengumuman
              </Button>
            </div>
          </div>
        </MotionReveal>

        {/* Interactive Split Spotlight + Selector Reel */}
        <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <Grid container spacing={5} alignItems='stretch'>
            {/* Left: Animated Spotlight Showcase */}
            <Grid size={{ xs: 12, lg: 7 }}>
              <Card
                className='relative flex h-full flex-col overflow-hidden border shadow-sm'
                sx={{
                  borderColor: activeItem.isPinned ? 'rgba(190, 18, 60, 0.45)' : `${activeMeta.accent}55`,
                  boxShadow: activeItem.isPinned ? '0 16px 42px -12px rgba(136, 19, 55, 0.24)' : undefined
                }}
              >
                <AnimatePresence mode='wait'>
                  <motion.div
                    key={activeItem.id}
                    initial={{ opacity: 0, y: 12, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                    transition={{ duration: 0.42, ease: CINEMATIC_EASE }}
                    className='flex flex-1 flex-col'
                  >
                    {/* Target Banner / Panggung Foto yang Disorot */}
                    <div ref={bannerTargetRef} className='relative'>
                      {activeItem.isPinned && (
                        <motion.div
                          aria-hidden='true'
                          animate={{ opacity: [0.35, 0.72, 0.35] }}
                          transition={{
                            duration: 3.6,
                            repeat: Infinity,
                            ease: 'easeInOut'
                          }}
                          className='pointer-events-none absolute inset-0 z-10'
                          style={{
                            boxShadow: 'inset 0 0 22px rgba(251, 191, 36, 0.28), 0 0 24px rgba(190, 18, 60, 0.28)'
                          }}
                        />
                      )}

                      {showPinnedLyricStage ? (
                        <Box className='relative'>
                          <PinnedLyricsBannerStage
                            active={sectionInView && activeItem.isPinned}
                            imageUrl={activeItem.imageUrl}
                            title={activeItem.title}
                            accentColor={activeMeta.accent}
                          />
                          <div className='pointer-events-none absolute left-4 top-3.5 z-20 flex flex-wrap items-center gap-1.5'>
                            <Chip
                              size='small'
                              color='warning'
                              icon={<i className='tabler-pin-filled text-xs' />}
                              label='Disematkan'
                            />
                            <Chip
                              size='small'
                              color={activeItem.scope === 'GLOBAL' ? 'secondary' : 'primary'}
                              label={activeItem.scope === 'GLOBAL' ? 'Global' : 'Kelas'}
                            />
                          </div>
                        </Box>
                      ) : activeItem.imageUrl ? (
                        <div className='relative h-64 w-full overflow-hidden bg-actionHover sm:h-72'>
                          <motion.img
                            src={activeItem.imageUrl}
                            alt={activeItem.title}
                            initial={{ scale: 1.05 }}
                            animate={{ scale: 1 }}
                            transition={{ duration: 6, ease: 'easeOut' }}
                            className='h-full w-full object-cover'
                          />
                          <div className='absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent' />
                          <div className='absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2'>
                            <Chip
                              size='small'
                              color={activeItem.scope === 'GLOBAL' ? 'secondary' : 'primary'}
                              label={activeItem.scope === 'GLOBAL' ? 'Global • Semua Pengguna' : 'Pengumuman Kelas'}
                            />
                            <Chip
                              size='small'
                              color={activeMeta.color}
                              icon={<i className={`${activeMeta.icon} text-xs`} />}
                              label={activeMeta.label}
                            />
                          </div>
                        </div>
                      ) : (
                        <Box
                          className='relative overflow-hidden px-6 pb-4 pt-6'
                          sx={{
                            background: `linear-gradient(135deg, rgba(136, 19, 55, 0.16) 0%, rgba(126, 34, 206, 0.12) 55%, rgba(0,0,0,0) 100%)`
                          }}
                        >
                          <div className='flex flex-wrap items-center gap-2'>
                            {activeItem.isPinned && (
                              <Chip
                                size='small'
                                variant='tonal'
                                color='warning'
                                icon={<i className='tabler-pin-filled text-xs' />}
                                label='Disematkan'
                              />
                            )}
                            <Chip
                              size='small'
                              variant='tonal'
                              color={activeItem.scope === 'GLOBAL' ? 'secondary' : 'primary'}
                              label={activeItem.scope === 'GLOBAL' ? 'Global • Sistem' : 'Pengumuman Kelas'}
                            />
                            <Chip
                              size='small'
                              variant='tonal'
                              color={activeMeta.color}
                              icon={<i className={`${activeMeta.icon} text-xs`} />}
                              label={activeMeta.label}
                            />
                          </div>
                        </Box>
                      )}
                    </div>

                    <CardContent className='flex flex-1 flex-col gap-3 p-6'>
                      {activeItem.training && (
                        <Box className='inline-flex w-fit items-center gap-1.5 rounded-lg bg-actionHover px-3 py-1 text-xs font-semibold text-primary'>
                          <i className='tabler-school text-base' />
                          <span>
                            {activeItem.training.code} — {activeItem.training.title}
                          </span>
                        </Box>
                      )}

                      <Typography
                        variant='h5'
                        className='font-bold leading-snug'
                        sx={{
                          textShadow: activeItem.isPinned ? '0 2px 12px rgba(190, 18, 60, 0.22)' : undefined
                        }}
                      >
                        {activeItem.title}
                      </Typography>

                      <Typography
                        variant='body1'
                        color='text.secondary'
                        className='line-clamp-4 whitespace-pre-line leading-relaxed'
                      >
                        {activeItem.content}
                      </Typography>

                      {(activeItem.scheduledAt || activeItem.expiresAt) && (
                        <Box className='flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-divider bg-actionHover/40 px-3.5 py-2 text-xs'>
                          <i className='tabler-calendar-clock text-base text-warning' />
                          <span>
                            {activeItem.scheduledAt ? `Jadwal Efektif: ${formatDateId(activeItem.scheduledAt)}` : ''}
                            {activeItem.scheduledAt && activeItem.expiresAt ? ' • ' : ''}
                            {activeItem.expiresAt ? `Hingga: ${formatDateId(activeItem.expiresAt)}` : ''}
                          </span>
                        </Box>
                      )}

                      <Divider className='mt-auto' />

                      <div className='flex flex-wrap items-center justify-between gap-3 pt-1'>
                        <div className='flex items-center gap-2.5'>
                          <Avatar className='bs-9 is-9 bg-primaryLight text-xs font-bold text-primary'>
                            {activeItem.authorName.charAt(0).toUpperCase()}
                          </Avatar>
                          <div>
                            <Typography variant='body2' className='font-semibold'>
                              {activeItem.authorName}
                            </Typography>
                            <Typography variant='caption' color='text.secondary'>
                              {activeItem.authorRole} • {formatDateId(activeItem.publishedAt)}
                            </Typography>
                          </div>
                        </div>

                        <Button
                          variant='contained'
                          size='small'
                          onClick={() => setReadingItem(activeItem)}
                          endIcon={<i className='tabler-arrow-up-right' />}
                        >
                          Baca Lengkap
                        </Button>
                      </div>
                    </CardContent>
                  </motion.div>
                </AnimatePresence>

                {/* Auto-play progress ribbon at bottom of Spotlight */}
                {displayList.length > 1 && !showPinnedLyricStage && (
                  <div className='h-1 w-full bg-actionHover'>
                    <motion.div
                      key={`${activeItem.id}-${paused ? 'paused' : 'play'}`}
                      initial={{ scaleX: 0 }}
                      animate={paused ? { scaleX: 0 } : { scaleX: 1 }}
                      transition={{
                        duration: AUTO_CYCLE_MS / 1000,
                        ease: 'linear'
                      }}
                      style={{
                        transformOrigin: '0% 50%',
                        height: '100%',
                        background: 'linear-gradient(90deg, #881337 0%, #7E22CE 60%, #B45309 100%)'
                      }}
                    />
                  </div>
                )}
              </Card>
            </Grid>

            {/* Right: Interactive Announcement Reel Playlist */}
            <Grid size={{ xs: 12, lg: 5 }}>
              <div className='flex h-full flex-col gap-3'>
                {displayList.slice(0, 5).map((item, idx) => {
                  const meta = CATEGORY_CONFIG[item.category] ?? CATEGORY_CONFIG.INFO
                  const isSelected = idx === safeIndex

                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: 16 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{
                        duration: 0.45,
                        delay: idx * 0.06,
                        ease: CINEMATIC_EASE
                      }}
                      whileHover={{ x: 4 }}
                    >
                      <Card
                        onClick={() => setActiveIndex(idx)}
                        className={classnames(
                          'cursor-pointer border transition-all',
                          isSelected ? 'bg-backgroundDefault shadow-sm' : 'bg-backgroundPaper hover:border-rose-800/35'
                        )}
                        sx={{
                          borderColor: isSelected ? 'rgba(190, 18, 60, 0.45)' : 'divider',
                          borderLeftWidth: isSelected ? '4px' : undefined,
                          borderLeftColor: isSelected ? '#9F1239' : undefined
                        }}
                      >
                        <CardContent className='flex items-start gap-3 p-4'>
                          {item.imageUrl ? (
                            <Avatar src={item.imageUrl} variant='rounded' className='bs-12 is-12 shrink-0' />
                          ) : (
                            <Avatar
                              variant='rounded'
                              className='bs-11 is-11 shrink-0'
                              sx={{
                                bgcolor: `${meta.accent}1A`,
                                color: meta.accent
                              }}
                            >
                              <i className={`${meta.icon} text-xl`} />
                            </Avatar>
                          )}

                          <div className='min-w-0 flex-1'>
                            <div className='mb-1 flex flex-wrap items-center gap-1.5'>
                              <Chip
                                size='small'
                                variant='tonal'
                                color={meta.color}
                                label={meta.label}
                                className='h-5 text-[10px] font-semibold'
                              />
                              <Typography variant='caption' color='text.secondary'>
                                {item.scope === 'GLOBAL' ? 'Global' : item.training?.code || 'Kelas'}
                              </Typography>
                            </div>

                            <Typography variant='subtitle2' className='line-clamp-1 font-semibold'>
                              {item.title}
                            </Typography>

                            <Typography variant='caption' color='text.secondary' className='line-clamp-1'>
                              {item.authorName} • {formatDateId(item.publishedAt)}
                            </Typography>
                          </div>

                          <IconButton
                            size='small'
                            aria-label='Baca detail'
                            onClick={e => {
                              e.stopPropagation()
                              setReadingItem(item)
                            }}
                          >
                            <i className='tabler-chevron-right text-lg' />
                          </IconButton>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )
                })}
              </div>
            </Grid>
          </Grid>
        </div>
      </div>

      {/* Detail Reader Dialog */}
      <Dialog open={Boolean(readingItem)} onClose={() => setReadingItem(null)} fullWidth maxWidth='md'>
        {readingItem && (
          <>
            <DialogTitle className='flex items-start gap-3 pb-3'>
              <Avatar variant='rounded' className='bs-11 is-11 bg-primaryLight text-primary'>
                <i className={`${CATEGORY_CONFIG[readingItem.category]?.icon || 'tabler-speakerphone'} text-xl`} />
              </Avatar>
              <div className='min-w-0 flex-1'>
                <div className='mb-1 flex flex-wrap gap-1.5'>
                  <Chip
                    size='small'
                    variant='tonal'
                    color={readingItem.scope === 'GLOBAL' ? 'secondary' : 'primary'}
                    label={readingItem.scope === 'GLOBAL' ? 'Global • Semua Pengguna' : 'Pengumuman Kelas'}
                  />
                  <Chip
                    size='small'
                    variant='tonal'
                    color={CATEGORY_CONFIG[readingItem.category]?.color || 'primary'}
                    label={CATEGORY_CONFIG[readingItem.category]?.label}
                  />
                </div>
                <Typography variant='h5' className='font-bold'>
                  {readingItem.title}
                </Typography>
              </div>
              <IconButton size='small' onClick={() => setReadingItem(null)}>
                <i className='tabler-x text-xl' />
              </IconButton>
            </DialogTitle>

            <Divider />

            <DialogContent className='flex flex-col gap-4 pt-4'>
              {readingItem.imageUrl && (
                <div className='overflow-hidden rounded-xl border border-divider'>
                  <img src={readingItem.imageUrl} alt={readingItem.title} className='max-h-96 w-full object-cover' />
                </div>
              )}

              {readingItem.training && (
                <Box className='flex items-center justify-between gap-3 rounded-xl border border-divider bg-actionHover/50 p-3.5'>
                  <div>
                    <Typography variant='caption' color='text.secondary'>
                      Pelatihan Terkait
                    </Typography>
                    <Typography variant='subtitle2' className='font-semibold'>
                      {readingItem.training.code} — {readingItem.training.title}
                    </Typography>
                  </div>
                  <Button
                    component={Link}
                    href={`/trainings/${readingItem.training.slug}`}
                    size='small'
                    variant='tonal'
                  >
                    Lihat Pelatihan
                  </Button>
                </Box>
              )}

              <Typography variant='body1' className='whitespace-pre-line leading-relaxed'>
                {readingItem.content}
              </Typography>

              <Divider />

              <Typography variant='caption' color='text.secondary'>
                Diterbitkan oleh <strong>{readingItem.authorName}</strong> ({readingItem.authorRole}) •{' '}
                {formatDateId(readingItem.publishedAt)}
              </Typography>
            </DialogContent>

            <Divider />

            <DialogActions sx={{ px: 3, py: 2 }}>
              <Button variant='contained' onClick={() => setReadingItem(null)}>
                Tutup
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </section>
  )
}

export default AnnouncementsSection
