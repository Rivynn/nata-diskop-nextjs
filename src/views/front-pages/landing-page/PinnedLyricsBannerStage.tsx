'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import '@fontsource-variable/playfair-display/wght-italic.css'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import Slider from '@mui/material/Slider'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import { AnimatePresence, motion, type Variants } from 'framer-motion'

import {
  DEFAULT_PINNED_LYRIC_CUES,
  DEFAULT_TRACK_DURATION_SEC,
  type LyricCueItem
} from './pinnedLyricsConfig'

export const PINNED_MUSIC_ENABLED =
  process.env.NEXT_PUBLIC_LANDING_PINNED_MUSIC_ENABLED !== 'false' &&
  process.env.NEXT_PUBLIC_LANDING_PINNED_MUSIC_ENABLED !== '0'

const SHOW_TIMING_EDITOR = process.env.NODE_ENV !== 'production'
const AUDIO_SRC = '/sound/cinta-terbaik.mpeg'

const sentenceContainerVariants: Variants = {
  hidden: {},
  visible: {},
  exit: {}
}

const wordVariants: Variants = {
  hidden: {
    opacity: 0,
    filter: 'blur(8px)',
    scale: 0.94
  },
  visible: ({ idx, total }: { idx: number; total: number }) => ({
    opacity: 1,
    filter: 'blur(0px)',
    scale: 1,
    transition: {
      duration: 0.48,
      delay: Math.max(0, total - 1 - idx) * 0.12,
      ease: [0.22, 1, 0.36, 1]
    }
  }),
  exit: ({ idx, total }: { idx: number; total: number }) => ({
    opacity: 0,
    filter: 'blur(8px)',
    scale: 0.94,
    transition: {
      duration: 0.42,
      delay: Math.max(0, total - 1 - idx) * 0.11,
      ease: [0.22, 1, 0.36, 1]
    }
  })
}

type Props = {
  /** True when #announcements is scrolled into view & pinned banner is active */
  active: boolean
  imageUrl?: string | null
  title: string
  accentColor?: string
}

const EqualizerBars = ({ playing }: { playing: boolean }) => (
  <span className='inline-flex items-end gap-[2.5px] bs-3.5' aria-hidden='true'>
    {[0.45, 1, 0.7].map((peak, idx) => (
      <motion.span
        key={idx}
        animate={
          playing
            ? { scaleY: [0.35, peak, 0.45, 0.95, 0.35] }
            : { scaleY: 0.35 }
        }
        transition={
          playing
            ? {
                duration: 0.85 + idx * 0.18,
                repeat: Infinity,
                ease: 'easeInOut'
              }
            : { duration: 0.25 }
        }
        style={{
          width: 2.5,
          height: 12,
          borderRadius: 99,
          transformOrigin: 'bottom',
          backgroundColor: 'currentColor'
        }}
      />
    ))}
  </span>
)

const PinnedLyricsBannerStage = ({
  active,
  imageUrl,
  title,
  accentColor = '#7367F0'
}: Props) => {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [cues, setCues] = useState<LyricCueItem[]>(DEFAULT_PINNED_LYRIC_CUES)
  const [isPlaying, setIsPlaying] = useState(false)
  const [awaitingGesture, setAwaitingGesture] = useState(false)
  const [audioDuration, setAudioDuration] = useState(DEFAULT_TRACK_DURATION_SEC)
  const [trackTime, setTrackTime] = useState(0)

  // Timing Studio Editor Modal State
  const [editorOpen, setEditorOpen] = useState(false)
  const [draftCues, setDraftCues] = useState<LyricCueItem[]>(
    DEFAULT_PINNED_LYRIC_CUES
  )
  const [savingCues, setSavingCues] = useState(false)
  const [editorFeedback, setEditorFeedback] = useState<{
    severity: 'success' | 'error'
    text: string
  } | null>(null)

  // Load saved lyric timing configuration
  useEffect(() => {
    let mounted = true
    fetch('/api/public/pinned-lyrics', { cache: 'no-store' })
      .then(res => res.json())
      .then(json => {
        if (!mounted) return
        if (Array.isArray(json?.data) && json.data.length > 0) {
          setCues(json.data)
        }
      })
      .catch(() => undefined)
    return () => {
      mounted = false
    }
  }, [])

  const tryPlayAudio = useCallback(async () => {
    const audio = audioRef.current
    if (!audio || !PINNED_MUSIC_ENABLED) return

    try {
      audio.muted = false
      audio.volume = 0.72
      await audio.play()
      setIsPlaying(true)
      setAwaitingGesture(false)
    } catch {
      setIsPlaying(false)
      setAwaitingGesture(true)
    }
  }, [])

  // Always auto-play & loop unmuted whenever pinned banner is visible (or editor open)
  useEffect(() => {
    if (!PINNED_MUSIC_ENABLED) return
    const audio = audioRef.current
    if (!audio) return

    if (active || editorOpen) {
      void tryPlayAudio()
    } else {
      audio.pause()
      setIsPlaying(false)
      setAwaitingGesture(false)
    }
  }, [active, editorOpen, tryPlayAudio])

  // Resume smoothly on first gesture if browser blocked initial unmuted autoplay
  useEffect(() => {
    if (!PINNED_MUSIC_ENABLED || !active || !awaitingGesture) return

    const onGesture = () => {
      void tryPlayAudio()
    }

    window.addEventListener('pointerdown', onGesture, { once: true, passive: true })
    window.addEventListener('keydown', onGesture, { once: true, passive: true })
    window.addEventListener('touchstart', onGesture, { once: true, passive: true })

    return () => {
      window.removeEventListener('pointerdown', onGesture)
      window.removeEventListener('keydown', onGesture)
      window.removeEventListener('touchstart', onGesture)
    }
  }, [active, awaitingGesture, tryPlayAudio])

  // Continuous playback time & lyric timeline clock
  useEffect(() => {
    if (!PINNED_MUSIC_ENABLED) return

    let rafId = 0
    let anchor = performance.now()

    const tick = (now: number) => {
      const audio = audioRef.current
      if (audio && !audio.paused && Number.isFinite(audio.currentTime)) {
        const dur =
          Number.isFinite(audio.duration) && audio.duration > 1
            ? audio.duration
            : DEFAULT_TRACK_DURATION_SEC
        const t = audio.currentTime % dur
        setTrackTime(t)
        anchor = now - t * 1000
      } else {
        const elapsed =
          ((now - anchor) / 1000) % Math.max(1, audioDuration)
        setTrackTime(elapsed)
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [audioDuration])

  if (!PINNED_MUSIC_ENABLED) {
    return null
  }

  const activeList = editorOpen && draftCues.length > 0 ? draftCues : cues
  const matchedCue =
    activeList.find(cue => trackTime >= cue.start && trackTime < cue.end) ??
    null
  const matchedWords = matchedCue ? matchedCue.text.split(/\s+/).filter(Boolean) : []

  const toggleEditorPlayPause = () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      audio.muted = false
      void audio
        .play()
        .then(() => {
          setIsPlaying(true)
          setAwaitingGesture(false)
        })
        .catch(() => undefined)
    } else {
      audio.pause()
      setIsPlaying(false)
    }
  }

  const seekToTime = (sec: number) => {
    const clamped = Math.max(0, Math.min(audioDuration, sec))
    setTrackTime(clamped)
    if (audioRef.current) {
      audioRef.current.currentTime = clamped
    }
  }

  const openEditor = () => {
    setDraftCues(cues.map(c => ({ ...c })))
    setEditorFeedback(null)
    setEditorOpen(true)
  }

  const updateDraftCue = (
    idx: number,
    patch: Partial<LyricCueItem>
  ) => {
    setDraftCues(prev =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    )
  }

  const stampCueStart = (idx: number) => {
    const currentSec = Number(trackTime.toFixed(1))
    setDraftCues(prev =>
      prev.map((item, i) => {
        if (i === idx) {
          return {
            ...item,
            start: currentSec,
            end: Math.max(Number((currentSec + 1.5).toFixed(1)), item.end)
          }
        }
        // Otomatis rapikan akhir kalimat sebelumnya agar ganti gantian pas
        if (i === idx - 1 && currentSec > item.start) {
          return { ...item, end: currentSec }
        }
        return item
      })
    )
  }

  const stampCueEnd = (idx: number) => {
    const currentSec = Number(trackTime.toFixed(1))
    setDraftCues(prev =>
      prev.map((item, i) => {
        if (i === idx) {
          return {
            ...item,
            end: Math.max(Number((item.start + 0.5).toFixed(1)), currentSec)
          }
        }
        // Otomatis sambungkan awal kalimat berikutnya
        if (i === idx + 1) {
          return {
            ...item,
            start: currentSec,
            end: Math.max(Number((currentSec + 1.5).toFixed(1)), item.end)
          }
        }
        return item
      })
    )
  }

  const handleSaveDraftCues = async () => {
    setSavingCues(true)
    setEditorFeedback(null)
    try {
      const res = await fetch('/api/public/pinned-lyrics', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cues: draftCues })
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal menyimpan timing lirik.')
      }
      if (Array.isArray(json?.data)) {
        setCues(json.data)
        setDraftCues(json.data)
      }
      setEditorFeedback({
        severity: 'success',
        text: 'Timing lirik berhasil disimpan permanen dan langsung aktif di banner.'
      })
    } catch (err) {
      setEditorFeedback({
        severity: 'error',
        text:
          err instanceof Error ? err.message : 'Gagal menyimpan timing lirik.'
      })
    } finally {
      setSavingCues(false)
    }
  }

  const handleCopyConfigTs = async () => {
    const snippet = JSON.stringify(draftCues, null, 2)
    try {
      await navigator.clipboard.writeText(snippet)
      setEditorFeedback({
        severity: 'success',
        text: 'JSON timing lirik berhasil disalin ke clipboard.'
      })
    } catch {
      // ignore clipboard restrictions
    }
  }

  return (
    <>
      <Box className='relative h-[300px] w-full overflow-hidden sm:h-[340px]'>
        <audio
          ref={audioRef}
          loop
          preload='metadata'
          playsInline
          onLoadedMetadata={e => {
            const dur = e.currentTarget.duration
            if (Number.isFinite(dur) && dur > 1) {
              setAudioDuration(dur)
            }
          }}
        >
          <source src={AUDIO_SRC} type='audio/mpeg' />
        </audio>

        {/* Living 2.5D Photo / Romantic Aurora Background */}
        <Box
          className='absolute inset-0 overflow-hidden'
          sx={{ perspective: '1000px' }}
        >
          {imageUrl ? (
            <motion.img
              src={imageUrl}
              alt={title}
              animate={{
                scale: [1.06, 1.13, 1.09, 1.06],
                x: [0, -10, 8, 0],
                y: [0, -6, 6, 0],
                rotate: [0, 0.7, -0.5, 0],
                rotateX: [0, 1.8, -1.2, 0],
                rotateY: [0, -2.2, 1.8, 0]
              }}
              transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
              className='absolute inset-0 h-full w-full object-cover object-center'
            />
          ) : (
            <motion.div
              animate={{
                scale: [1.02, 1.08, 1.02]
              }}
              transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
              className='absolute inset-0 h-full w-full'
              style={{
                background: `linear-gradient(125deg, #FB7185CC 0%, #C084FCCC 42%, ${accentColor}BA 72%, #FBBF24BB 100%)`
              }}
            />
          )}
        </Box>

        {/* Soft romantic blush & warm sunset aura wash (tidak gelap, tetap cerah & romantis) */}
        <Box
          aria-hidden='true'
          className='pointer-events-none absolute inset-0'
          sx={{
            background: imageUrl
              ? 'radial-gradient(ellipse at center, rgba(28, 14, 26, 0.24) 0%, rgba(244, 114, 182, 0.14) 48%, rgba(251, 191, 36, 0.10) 100%)'
              : 'radial-gradient(circle at 25% 30%, rgba(255, 241, 242, 0.25) 0%, rgba(251, 113, 133, 0.10) 55%, rgba(30, 14, 34, 0.18) 100%)'
          }}
        />

        {/* Warm romantic champagne light ray sweeping gently across frame */}
        <motion.div
          aria-hidden='true'
          animate={{ x: ['-120%', '160%'] }}
          transition={{
            duration: 9.5,
            repeat: Infinity,
            repeatDelay: 2.2,
            ease: 'easeInOut'
          }}
          className='pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12'
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,240,245,0.22) 50%, rgba(255,255,255,0) 100%)'
          }}
        />

        {/* Dreamy rose-gold & pearl bokeh particles */}
        {[
          { left: '14%', top: '26%', size: 9, dur: 5.4, delay: 0, glow: 'rgba(255, 228, 230, 0.92)' },
          { left: '79%', top: '22%', size: 11, dur: 6.2, delay: 1.0, glow: 'rgba(254, 243, 199, 0.90)' },
          { left: '22%', top: '76%', size: 7, dur: 4.9, delay: 0.7, glow: 'rgba(255, 228, 230, 0.88)' },
          { left: '84%', top: '70%', size: 9, dur: 5.8, delay: 1.7, glow: 'rgba(251, 207, 232, 0.90)' },
          { left: '50%', top: '18%', size: 6, dur: 6.5, delay: 0.4, glow: 'rgba(255, 255, 255, 0.85)' }
        ].map((dot, idx) => (
          <motion.span
            key={idx}
            aria-hidden='true'
            animate={{
              y: [-9, 9, -9],
              opacity: [0.3, 0.85, 0.3],
              scale: [0.85, 1.25, 0.85]
            }}
            transition={{
              duration: dot.dur,
              delay: dot.delay,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
            style={{
              position: 'absolute',
              left: dot.left,
              top: dot.top,
              width: dot.size,
              height: dot.size,
              borderRadius: '50%',
              background: dot.glow,
              boxShadow: `0 0 14px ${dot.glow}`,
              pointerEvents: 'none'
            }}
          />
        ))}

        {/* Subtle Top-Right Always-On Audio Badge + Timing Editor Control */}
        <Box className='absolute right-3.5 top-3.5 z-30 flex items-center gap-1.5 rounded-full border border-white/35 bg-rose-950/30 px-2.5 py-1 text-white shadow-sm backdrop-blur-md'>
          <EqualizerBars playing={isPlaying} />
          <Typography
            variant='caption'
            className='cursor-pointer select-none px-1 text-[11px] font-semibold tracking-wide text-white'
            onClick={() => {
              if (!isPlaying) {
                void tryPlayAudio()
              }
            }}
          >
            {awaitingGesture && !isPlaying
              ? 'Putar Musik'
              : '♪ Cinta Terbaik'}
          </Typography>

          {SHOW_TIMING_EDITOR && (
            <Tooltip title='Atur waktu & kalimat lirik'>
              <IconButton
                size='small'
                onClick={openEditor}
                aria-label='Atur waktu lirik'
                sx={{ color: '#fff', p: 0.35 }}
              >
                <i className='tabler-adjustments-horizontal text-sm' />
              </IconButton>
            </Tooltip>
          )}
        </Box>

        {/* Pure Romantic Text Overlay (Tanpa background kotak; kata muncul & hilang dari kanan ke kiri satu per satu) */}
        <Box className='pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-6 text-center'>
          <AnimatePresence mode='wait'>
            {matchedCue && (
              <motion.div
                key={`${matchedCue.start}-${matchedCue.text}`}
                variants={sentenceContainerVariants}
                initial='hidden'
                animate='visible'
                exit='exit'
                className='max-w-xl'
              >
                <Typography
                  component='div'
                  variant='h4'
                  className='flex flex-wrap items-center justify-center gap-x-2 gap-y-1 select-none text-center font-semibold leading-relaxed tracking-wide sm:text-[1.85rem]'
                  sx={{
                    color: '#FFF9F7',
                    fontStyle: 'italic',
                    fontFamily:
                      '"Playfair Display Variable", "Playfair Display", Georgia, serif',
                    textShadow:
                      '0 2px 10px rgba(0, 0, 0, 0.72), 0 4px 24px rgba(0, 0, 0, 0.52), 0 0 28px rgba(251, 113, 133, 0.55)'
                  }}
                >
                  {matchedWords.map((word, idx) => (
                    <motion.span
                      key={`${matchedCue.text}-${idx}`}
                      variants={wordVariants}
                      custom={{ idx, total: matchedWords.length }}
                      className='inline-block'
                    >
                      {word}
                    </motion.span>
                  ))}
                </Typography>
              </motion.div>
            )}
          </AnimatePresence>
        </Box>
      </Box>

      {/* Interactive Lyric Timing Studio Dialog */}
      <Dialog
        open={editorOpen}
        onClose={() => !savingCues && setEditorOpen(false)}
        fullWidth
        maxWidth='md'
      >
        <DialogTitle className='flex items-start gap-3 pb-3'>
          <Avatar
            variant='rounded'
            className='bs-11 is-11 bg-primaryLight text-primary'
          >
            <i className='tabler-music-cog text-xl' />
          </Avatar>
          <Box className='min-w-0 flex-1'>
            <Typography variant='h6' className='font-semibold'>
              Studio Pengatur Waktu Lirik Lagu
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Putar lagu dan klik <strong>Set Mulai / Selesai</strong> tepat
              ketika kalimat terdengar agar sinkron sempurna layaknya video lirik.
            </Typography>
          </Box>
          <IconButton
            size='small'
            disabled={savingCues}
            onClick={() => setEditorOpen(false)}
          >
            <i className='tabler-x text-xl' />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent className='pt-4'>
          <Stack spacing={3}>
            {editorFeedback && (
              <Alert
                severity={editorFeedback.severity}
                onClose={() => setEditorFeedback(null)}
              >
                {editorFeedback.text}
              </Alert>
            )}

            {/* Live Scrubber & Video Preview */}
            <Box className='rounded-xl border border-divider bg-actionHover/40 p-4'>
              <Box className='mb-3 flex flex-wrap items-center justify-between gap-2'>
                <Box className='flex items-center gap-2'>
                  <Button
                    size='small'
                    variant='contained'
                    onClick={toggleEditorPlayPause}
                    startIcon={
                      <i
                        className={
                          isPlaying ? 'tabler-player-pause' : 'tabler-player-play'
                        }
                      />
                    }
                  >
                    {isPlaying ? 'Jeda' : 'Putar Audio'}
                  </Button>
                  <Chip
                    size='small'
                    color='primary'
                    variant='tonal'
                    label={`Posisi: ${trackTime.toFixed(1)}s / ${audioDuration.toFixed(1)}s`}
                  />
                </Box>

                <Typography variant='caption' color='text.secondary'>
                  Lirik aktif:{' '}
                  <strong>{matchedCue?.text || '(Jeda / Transisi)'}</strong>
                </Typography>
              </Box>

              <Slider
                size='small'
                min={0}
                max={audioDuration}
                step={0.1}
                value={Math.min(trackTime, audioDuration)}
                onChange={(_, val) => seekToTime(Number(val))}
                valueLabelDisplay='auto'
                valueLabelFormat={v => `${v.toFixed(1)}s`}
              />
            </Box>

            {/* Editable Cues List */}
            <Stack spacing={2}>
              {draftCues.map((cue, idx) => {
                const isCueNow =
                  trackTime >= cue.start && trackTime < cue.end

                return (
                  <Box
                    key={idx}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      isCueNow
                        ? 'border-primary bg-primaryLight/20'
                        : 'border-divider'
                    }`}
                  >
                    <Stack spacing={2}>
                      <Box className='flex flex-wrap items-center justify-between gap-2'>
                        <Box className='flex items-center gap-2'>
                          <Chip
                            size='small'
                            color={isCueNow ? 'primary' : 'default'}
                            label={`Kalimat ${idx + 1}`}
                          />
                          <Button
                            size='small'
                            variant='text'
                            startIcon={<i className='tabler-player-play text-sm' />}
                            onClick={() => seekToTime(cue.start)}
                          >
                            Tes dari {cue.start}s
                          </Button>
                        </Box>

                        <Box className='flex items-center gap-1'>
                          <Button
                            size='small'
                            variant='tonal'
                            color='primary'
                            onClick={() => stampCueStart(idx)}
                          >
                            Set Mulai ({trackTime.toFixed(1)}s)
                          </Button>
                          <Button
                            size='small'
                            variant='tonal'
                            color='warning'
                            onClick={() => stampCueEnd(idx)}
                          >
                            Set Selesai ({trackTime.toFixed(1)}s)
                          </Button>
                          <IconButton
                            size='small'
                            color='error'
                            disabled={draftCues.length <= 1}
                            onClick={() =>
                              setDraftCues(prev =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                          >
                            <i className='tabler-trash text-lg' />
                          </IconButton>
                        </Box>
                      </Box>

                      <Box className='grid grid-cols-1 gap-3 sm:grid-cols-12'>
                        <TextField
                          size='small'
                          label='Teks Kalimat'
                          value={cue.text}
                          onChange={e =>
                            updateDraftCue(idx, { text: e.target.value })
                          }
                          className='sm:col-span-6'
                        />
                        <TextField
                          size='small'
                          type='number'
                          label='Mulai (detik)'
                          value={cue.start}
                          onChange={e =>
                            updateDraftCue(idx, {
                              start: Math.max(0, Number(e.target.value) || 0)
                            })
                          }
                          inputProps={{ step: 0.1, min: 0, max: audioDuration }}
                          className='sm:col-span-3'
                        />
                        <TextField
                          size='small'
                          type='number'
                          label='Selesai (detik)'
                          value={cue.end}
                          onChange={e =>
                            updateDraftCue(idx, {
                              end: Math.max(0.2, Number(e.target.value) || 0.2)
                            })
                          }
                          inputProps={{ step: 0.1, min: 0.2, max: audioDuration }}
                          className='sm:col-span-3'
                        />
                      </Box>
                    </Stack>
                  </Box>
                )
              })}

              <Box className='flex flex-wrap items-center justify-between gap-2'>
                <Button
                  size='small'
                  variant='tonal'
                  startIcon={<i className='tabler-plus' />}
                  onClick={() => {
                    const lastEnd =
                      draftCues[draftCues.length - 1]?.end ?? 0
                    setDraftCues(prev => [
                      ...prev,
                      {
                        start: Number(lastEnd.toFixed(1)),
                        end: Number(
                          Math.min(audioDuration, lastEnd + 5).toFixed(1)
                        ),
                        text: ''
                      }
                    ])
                  }}
                >
                  Tambah Baris Kalimat
                </Button>

                <Box className='flex items-center gap-2'>
                  <Button
                    size='small'
                    variant='outlined'
                    color='secondary'
                    onClick={() =>
                      setDraftCues(DEFAULT_PINNED_LYRIC_CUES.map(c => ({ ...c })))
                    }
                  >
                    Reset Default
                  </Button>
                  <Button
                    size='small'
                    variant='outlined'
                    startIcon={<i className='tabler-copy' />}
                    onClick={handleCopyConfigTs}
                  >
                    Salin JSON
                  </Button>
                </Box>
              </Box>
            </Stack>
          </Stack>
        </DialogContent>

        <Divider />

        <DialogActions sx={{ px: 3, py: 2.5 }}>
          <Button
            color='secondary'
            variant='tonal'
            disabled={savingCues}
            onClick={() => setEditorOpen(false)}
          >
            Tutup
          </Button>
          <Button
            variant='contained'
            disabled={savingCues}
            onClick={handleSaveDraftCues}
            startIcon={<i className='tabler-device-floppy' />}
          >
            {savingCues ? 'Menyimpan...' : 'Simpan Timing Lirik'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export default PinnedLyricsBannerStage
