'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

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
import {
  CINEMATIC_EASE,
  MotionReveal
} from '@views/front-pages/landing-page/MotionPrimitives'
import PinnedLyricsBannerStage, {
  PINNED_MUSIC_ENABLED
} from '@views/front-pages/landing-page/PinnedLyricsBannerStage'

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
    accent: '#7367F0'
  },
  SCHEDULE_CHANGE: {
    label: 'Perubahan Jadwal',
    icon: 'tabler-calendar-time',
    color: 'warning',
    accent: '#FF9F43'
  },
  CANCELLATION: {
    label: 'Kelas Dibatalkan',
    icon: 'tabler-calendar-off',
    color: 'error',
    accent: '#EA5455'
  },
  URGENT: {
    label: 'Penting & Mendesak',
    icon: 'tabler-urgent',
    color: 'error',
    accent: '#EA5455'
  },
  SYSTEM: {
    label: 'Sistem & Maintenance',
    icon: 'tabler-tools',
    color: 'info',
    accent: '#00CFE8'
  }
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
  const sectionInView = useInView(sectionRef, { amount: 0.28 })

  const [items, setItems] = useState<PublicAnnouncementItem[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [readingItem, setReadingItem] =
    useState<PublicAnnouncementItem | null>(null)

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

  const displayList = useMemo(
    () => (items.length > 0 ? items : FALLBACK_ANNOUNCEMENTS),
    [items]
  )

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
      className='relative overflow-hidden bg-backgroundPaper plb-16'
    >
      <div className={classnames('flex flex-col gap-8', frontCommonStyles.layoutSpacing)}>
        {/* Live Broadcast Ticker Bar (video newsroom feel) */}
        <MotionReveal y={20}>
          <Box
            className='flex items-center overflow-hidden rounded-2xl border border-divider bg-backgroundDefault shadow-xs'
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <Box className='flex shrink-0 items-center gap-2 bg-primary px-4 py-2.5 text-white'>
              <motion.span
                animate={{ scale: [1, 1.35, 1], opacity: [1, 0.5, 1] }}
                transition={{ duration: 1.6, repeat: Infinity }}
                className='inline-block h-2.5 w-2.5 rounded-full bg-white'
              />
              <Typography
                variant='caption'
                className='font-bold uppercase tracking-wider text-white'
              >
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
                  const meta =
                    CATEGORY_CONFIG[item.category] ?? CATEGORY_CONFIG.INFO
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
                        label={
                          item.scope === 'GLOBAL'
                            ? 'GLOBAL'
                            : item.training?.code || 'KELAS'
                        }
                        className='h-5 text-[11px] font-bold'
                      />
                      <Typography
                        variant='body2'
                        className='font-medium text-textPrimary'
                      >
                        {item.title}
                      </Typography>
                      <span className='text-textDisabled'>•</span>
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
                  color='primary'
                  icon={<i className='tabler-speakerphone text-sm' />}
                  label='PAPAN PENGUMUMAN'
                />
                {items.length > 0 && (
                  <Chip
                    size='small'
                    variant='outlined'
                    color='success'
                    label={`${items.length} info aktif`}
                  />
                )}
              </div>
              <Typography variant='h4' className='font-bold'>
                Pengumuman & Informasi{' '}
                <span className='relative z-[1] font-extrabold text-primary'>
                  Terbaru
                </span>
              </Typography>
              <Typography color='text.secondary' className='mt-1 max-w-2xl'>
                Pengumuman penting kelas pelatihan, penyesuaian jadwal, dan siaran
                pemeliharaan sistem agar peserta selalu mendapat pembaruan tepat waktu.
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
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <Grid container spacing={5} alignItems='stretch'>
            {/* Left: Animated Spotlight Showcase */}
            <Grid size={{ xs: 12, lg: 7 }}>
              <Card
                className='relative flex h-full flex-col overflow-hidden border shadow-sm'
                sx={{ borderColor: `${activeMeta.accent}55` }}
              >
                <AnimatePresence mode='wait'>
                  <motion.div
                    key={activeItem.id}
                    initial={{ opacity: 0, y: 14, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.99 }}
                    transition={{ duration: 0.45, ease: CINEMATIC_EASE }}
                    className='flex flex-1 flex-col'
                  >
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
                            color={
                              activeItem.scope === 'GLOBAL'
                                ? 'secondary'
                                : 'primary'
                            }
                            label={
                              activeItem.scope === 'GLOBAL'
                                ? 'Global'
                                : 'Kelas'
                            }
                          />
                        </div>
                      </Box>
                    ) : activeItem.imageUrl ? (
                      <div className='relative h-64 w-full overflow-hidden bg-actionHover sm:h-72'>
                        <motion.img
                          src={activeItem.imageUrl}
                          alt={activeItem.title}
                          initial={{ scale: 1.06 }}
                          animate={{ scale: 1 }}
                          transition={{ duration: 6, ease: 'easeOut' }}
                          className='h-full w-full object-cover'
                        />
                        <div className='absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent' />
                        <div className='absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2'>
                          <Chip
                            size='small'
                            color={
                              activeItem.scope === 'GLOBAL'
                                ? 'secondary'
                                : 'primary'
                            }
                            label={
                              activeItem.scope === 'GLOBAL'
                                ? 'Global • Semua Pengguna'
                                : 'Pengumuman Kelas'
                            }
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
                          background: `linear-gradient(135deg, ${activeMeta.accent}1E 0%, rgba(0,0,0,0) 80%)`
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
                            color={
                              activeItem.scope === 'GLOBAL'
                                ? 'secondary'
                                : 'primary'
                            }
                            label={
                              activeItem.scope === 'GLOBAL'
                                ? 'Global • Sistem'
                                : 'Pengumuman Kelas'
                            }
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

                    <CardContent className='flex flex-1 flex-col gap-3 p-6'>
                      {activeItem.training && (
                        <Box className='inline-flex w-fit items-center gap-1.5 rounded-lg bg-actionHover px-3 py-1 text-xs font-semibold text-primary'>
                          <i className='tabler-school text-base' />
                          <span>
                            {activeItem.training.code} —{' '}
                            {activeItem.training.title}
                          </span>
                        </Box>
                      )}

                      <Typography variant='h5' className='font-bold leading-snug'>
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
                            {activeItem.scheduledAt
                              ? `Jadwal Efektif: ${formatDateId(activeItem.scheduledAt)}`
                              : ''}
                            {activeItem.scheduledAt && activeItem.expiresAt
                              ? ' • '
                              : ''}
                            {activeItem.expiresAt
                              ? `Hingga: ${formatDateId(activeItem.expiresAt)}`
                              : ''}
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
                              {activeItem.authorRole} •{' '}
                              {formatDateId(activeItem.publishedAt)}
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

                {/* Video-like auto-play progress ribbon at bottom of Spotlight */}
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
                        backgroundColor: activeMeta.accent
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
                  const meta =
                    CATEGORY_CONFIG[item.category] ?? CATEGORY_CONFIG.INFO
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
                          isSelected
                            ? 'bg-backgroundDefault shadow-sm'
                            : 'bg-backgroundPaper hover:border-primary/40'
                        )}
                        sx={{
                          borderColor: isSelected ? meta.accent : 'divider',
                          borderLeftWidth: isSelected ? '4px' : undefined,
                          borderLeftColor: isSelected ? meta.accent : undefined
                        }}
                      >
                        <CardContent className='flex items-start gap-3 p-4'>
                          {item.imageUrl ? (
                            <Avatar
                              src={item.imageUrl}
                              variant='rounded'
                              className='bs-12 is-12 shrink-0'
                            />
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
                              <Typography
                                variant='caption'
                                color='text.secondary'
                              >
                                {item.scope === 'GLOBAL'
                                  ? 'Global'
                                  : item.training?.code || 'Kelas'}
                              </Typography>
                            </div>

                            <Typography
                              variant='subtitle2'
                              className='line-clamp-1 font-semibold'
                            >
                              {item.title}
                            </Typography>

                            <Typography
                              variant='caption'
                              color='text.secondary'
                              className='line-clamp-1'
                            >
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
      <Dialog
        open={Boolean(readingItem)}
        onClose={() => setReadingItem(null)}
        fullWidth
        maxWidth='md'
      >
        {readingItem && (
          <>
            <DialogTitle className='flex items-start gap-3 pb-3'>
              <Avatar
                variant='rounded'
                className='bs-11 is-11 bg-primaryLight text-primary'
              >
                <i
                  className={`${
                    CATEGORY_CONFIG[readingItem.category]?.icon ||
                    'tabler-speakerphone'
                  } text-xl`}
                />
              </Avatar>
              <div className='min-w-0 flex-1'>
                <div className='mb-1 flex flex-wrap gap-1.5'>
                  <Chip
                    size='small'
                    variant='tonal'
                    color={
                      readingItem.scope === 'GLOBAL' ? 'secondary' : 'primary'
                    }
                    label={
                      readingItem.scope === 'GLOBAL'
                        ? 'Global • Semua Pengguna'
                        : 'Pengumuman Kelas'
                    }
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
                  <img
                    src={readingItem.imageUrl}
                    alt={readingItem.title}
                    className='max-h-96 w-full object-cover'
                  />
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

              <Typography
                variant='body1'
                className='whitespace-pre-line leading-relaxed'
              >
                {readingItem.content}
              </Typography>

              <Divider />

              <Typography variant='caption' color='text.secondary'>
                Diterbitkan oleh <strong>{readingItem.authorName}</strong> (
                {readingItem.authorRole}) •{' '}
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
