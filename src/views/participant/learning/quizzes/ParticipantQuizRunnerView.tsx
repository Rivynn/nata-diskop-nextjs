'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

import { AnimatePresence, motion } from 'framer-motion'

import { notify } from '@/libs/toast'
import type { QuizQuestionType } from '@/generated/prisma/client'
import type {
  ParticipantQuizDetailDTO,
  ParticipantQuizItemDTO
} from '@/services/quiz-arena.service'
import GamificationLeaderboardCard from '@/views/quizzes/GamificationLeaderboardCard'

import GarticCanvasBoard from './GarticCanvasBoard'
import SketchArenaRoomBoard from './SketchArenaRoomBoard'

type Props = {
  trainingId: string
  arenaId: string
}

type AnswerDraft = {
  selectedOptionId?: string
  essayText?: string
  wordGuess?: string
  cardMastered?: boolean
  cardsFlippedCount?: number
  garticGuess?: string
  drawingSnapshotUrl?: string
  elapsedSeconds?: number
}

const CHOICE_PALETTE = ['#EA5455', '#28C76F', '#FF9F43', '#00CFE8', '#7367F0', '#9E95F5']
const CHOICE_SHAPES = ['▲', '◆', '●', '■', '★', '✦']

const MODE_LABELS: Record<QuizQuestionType, string> = {
  MULTIPLE_CHOICE: 'Pilihan Ganda Cepat',
  ESSAY: 'Essay Auto-Score',
  WORD_BLANK: 'Tebak Huruf',
  CARD_FLIP: 'Card Flip Memori',
  GARTIC_CONCEPT: 'Arena Sketsa Konsep'
}

const formatElapsed = (secs: number) => {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const ParticipantQuizRunnerView = ({ trainingId, arenaId }: Props) => {
  const [data, setData] = useState<ParticipantQuizDetailDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [mode, setMode] = useState<'play' | 'result' | 'room'>('play')
  const [activeIndex, setActiveIndex] = useState(0)
  const [drafts, setDrafts] = useState<Record<string, AnswerDraft>>({})
  const [flippedMap, setFlippedMap] = useState<Record<string, boolean>>({})
  const [timeLeft, setTimeLeft] = useState<number | null>(null)
  const [questionStartedAt, setQuestionStartedAt] = useState<number>(Date.now())
  const [quizStartedAt, setQuizStartedAt] = useState<number>(Date.now())
  const [elapsedQuizSec, setElapsedQuizSec] = useState(0)

  const loadDetail = useCallback(async () => {
    if (!trainingId || !arenaId) return
    try {
      setLoading(true)
      setError(null)
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}`,
        { cache: 'no-store' }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memuat arena kuis.')
      }

      const payload = json.data as ParticipantQuizDetailDTO
      setData(payload)
      setQuizStartedAt(Date.now())
      setElapsedQuizSec(0)

      const isPureSketch =
        payload.arena.consistentType === 'GARTIC_CONCEPT' ||
        (payload.items.length > 0 && payload.items.every(i => i.type === 'GARTIC_CONCEPT'))

      if (isPureSketch) {
        setMode('room')
      } else if (
        payload.myAttempts.length > 0 &&
        (payload.arena.status === 'LOCKED' || !payload.arena.allowRetry)
      ) {
        setMode('result')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat kuis.')
    } finally {
      setLoading(false)
    }
  }, [arenaId, trainingId])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  // Real-time elapsed quiz clock
  useEffect(() => {
    if (mode !== 'play') return
    const timer = window.setInterval(() => {
      setElapsedQuizSec(Math.max(0, Math.floor((Date.now() - quizStartedAt) / 1000)))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [mode, quizStartedAt])

  const activeItem: ParticipantQuizItemDTO | null = useMemo(() => {
    if (!data?.items.length) return null
    return data.items[activeIndex] ?? data.items[0] ?? null
  }, [activeIndex, data?.items])

  useEffect(() => {
    if (mode !== 'play' || !activeItem) {
      setTimeLeft(null)
      return
    }
    setQuestionStartedAt(Date.now())
    setTimeLeft(activeItem.timerSeconds ?? null)
  }, [activeIndex, activeItem, mode])

  useEffect(() => {
    if (mode !== 'play' || timeLeft === null || timeLeft <= 0) return
    const timer = window.setInterval(() => {
      setTimeLeft(prev => (prev !== null && prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [mode, timeLeft])

  // Hitung estimasi streak langsung saat bermain (Card Flip mastery / pilihan terisi)
  const liveAnsweredStreak = useMemo(() => {
    if (!data) return 0
    let s = 0
    for (const item of data.items) {
      const d = drafts[item.id]
      if (!d) continue
      if (item.type === 'CARD_FLIP' && d.cardMastered) s++
      else if (d.selectedOptionId || d.wordGuess || d.essayText) s++
    }
    return s
  }, [data, drafts])

  const updateDraft = useCallback(
    (itemId: string, patch: Partial<AnswerDraft>) => {
      setDrafts(prev => ({
        ...prev,
        [itemId]: {
          ...prev[itemId],
          ...patch
        }
      }))
    },
    []
  )

  const handleSelectOption = (item: ParticipantQuizItemDTO, optionId: string) => {
    const elapsedSeconds = Number(((Date.now() - questionStartedAt) / 1000).toFixed(1))
    updateDraft(item.id, {
      selectedOptionId: optionId,
      elapsedSeconds
    })
  }

  const handleToggleCardFlip = (itemId: string) => {
    setFlippedMap(prev => {
      const next = !prev[itemId]
      const currentCount = drafts[itemId]?.cardsFlippedCount ?? 0
      updateDraft(itemId, {
        cardsFlippedCount: currentCount + 1
      })
      return { ...prev, [itemId]: next }
    })
  }

  const handleSubmitQuiz = async () => {
    if (!data) return
    setSubmitting(true)
    try {
      const totalDuration = Math.max(1, Math.floor((Date.now() - quizStartedAt) / 1000))
      const answersPayload = data.items.map(it => {
        const d = drafts[it.id] ?? {}
        return {
          quizItemId: it.id,
          selectedOptionId: d.selectedOptionId ?? null,
          essayText: d.essayText ?? null,
          wordGuess: d.wordGuess?.toLowerCase() ?? null,
          cardMastered: d.cardMastered ?? null,
          cardsFlippedCount: d.cardsFlippedCount ?? 0,
          garticGuess: d.garticGuess ?? null,
          drawingSnapshotUrl: d.drawingSnapshotUrl ?? null,
          elapsedSeconds: d.elapsedSeconds ?? null
        }
      })

      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            durationSeconds: totalDuration,
            answers: answersPayload
          })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal mengirim jawaban kuis.')
      }

      setData(json.data as ParticipantQuizDetailDTO)
      setMode('result')
      notify.success('Jawaban selesai dinilai otomatis!')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal mengirim jawaban.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRestartQuiz = () => {
    setDrafts({})
    setFlippedMap({})
    setActiveIndex(0)
    setQuizStartedAt(Date.now())
    setElapsedQuizSec(0)
    setMode('play')
  }

  if (loading && !data) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={100} />
        </Grid>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Skeleton variant='rounded' height={420} />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Skeleton variant='rounded' height={420} />
        </Grid>
      </Grid>
    )
  }

  if (error || !data) {
    return (
      <Alert
        severity='error'
        action={
          <Button color='inherit' size='small' onClick={() => void loadDetail()}>
            Muat Ulang
          </Button>
        }
      >
        {error || 'Arena kuis tidak ditemukan.'}
      </Alert>
    )
  }

  const { arena } = data
  const listHref = `/participant/trainings/${arena.trainingId}/learning/quizzes`
  const latestAttempt = data.myAttempts[0] ?? null
  const isLocked = arena.status === 'LOCKED'
  const reachedMax = Boolean(arena.maxAttempts && arena.myAttemptsCount >= arena.maxAttempts)
  const canPlayNow = !isLocked && (!latestAttempt || (arena.allowRetry && !reachedMax))
  const isPureSketch =
    arena.consistentType === 'GARTIC_CONCEPT' ||
    (data.items.length > 0 && data.items.every(i => i.type === 'GARTIC_CONCEPT'))

  return (
    <Grid container spacing={6}>
      {/* Top Bar */}
      <Grid size={{ xs: 12 }}>
        <Card variant='outlined' className='rounded-2xl'>
          <CardContent className='p-5 flex flex-wrap items-center justify-between gap-4'>
            <div className='flex items-center gap-3 min-w-0'>
              <Button
                component={Link}
                href={listHref}
                variant='tonal'
                color='secondary'
                size='small'
                startIcon={<i className='tabler-arrow-left' />}
              >
                Kuis &amp; Arena
              </Button>
              <div className='min-w-0'>
                <div className='flex flex-wrap items-center gap-2 mb-0.5'>
                  <Chip
                    size='small'
                    color={arena.category === 'FUN_ARENA' ? 'warning' : 'primary'}
                    label={arena.category === 'FUN_ARENA' ? 'FUN ARENA · XP' : 'EVALUASI NILAI'}
                    sx={{ fontWeight: 700 }}
                  />
                  <Chip
                    size='small'
                    variant='tonal'
                    color={isLocked ? 'error' : 'success'}
                    label={isLocked ? 'Terkunci' : 'Terbuka (OPEN)'}
                  />
                  <Chip size='small' variant='outlined' label={arena.language} />
                  <Chip
                    size='small'
                    variant='tonal'
                    color='info'
                    label={
                      arena.questionOrder === 'RANDOM' ? 'Urutan Soal Acak' : 'Urutan Berurutan'
                    }
                  />
                </div>
                <Typography variant='h5' className='font-bold truncate'>
                  {arena.title}
                </Typography>
              </div>
            </div>

            <div className='flex flex-wrap items-center gap-2'>
              {mode === 'play' && (
                <>
                  <Chip
                    color='secondary'
                    variant='tonal'
                    icon={<i className='tabler-stopwatch text-base' />}
                    label={`Waktu: ${formatElapsed(elapsedQuizSec)}`}
                    sx={{ fontWeight: 700 }}
                  />
                  {liveAnsweredStreak >= 2 && (
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ repeat: Infinity, duration: 1.4 }}
                    >
                      <Chip
                        color='error'
                        label={`🔥 ${liveAnsweredStreak} Beruntun!`}
                        sx={{ fontWeight: 700 }}
                      />
                    </motion.div>
                  )}
                </>
              )}

              {arena.hasGartic && (
                <Tabs
                  value={mode === 'room' ? 'room' : 'quiz'}
                  onChange={(_, v) => setMode(v === 'room' ? 'room' : 'play')}
                >
                  <Tab value='room' label='Room Mabar Real-Time' />
                  {!isPureSketch && <Tab value='quiz' label='Kuis Soal' />}
                </Tabs>
              )}

              {!arena.hasGartic && latestAttempt && (
                <Button
                  size='small'
                  variant={mode === 'result' ? 'contained' : 'tonal'}
                  color='info'
                  onClick={() => setMode('result')}
                >
                  Hasil Saya ({latestAttempt.percentageScore}%)
                </Button>
              )}

              {!arena.hasGartic && canPlayNow && mode === 'result' && (
                <Button
                  size='small'
                  variant='contained'
                  color='primary'
                  startIcon={<i className='tabler-player-play' />}
                  onClick={handleRestartQuiz}
                >
                  Kerjakan Lagi
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </Grid>

      {/* REAL-TIME MULTIPLAYER SKETCH ROOM MODE */}
      {mode === 'room' && (
        <Grid size={{ xs: 12 }}>
          <SketchArenaRoomBoard
            trainingId={arena.trainingId}
            arenaId={arena.id}
            arenaLocked={isLocked}
          />
        </Grid>
      )}

      {/* QUIZ RUNNER / RESULT MODE */}
      {mode !== 'room' && (
        <>
          <Grid size={{ xs: 12, lg: 8 }}>
            {isLocked && mode === 'play' && (
              <Alert severity='warning' className='mb-4'>
                Kuis / Arena ini sedang dikunci oleh Pegawai atau Admin. Anda dapat melihat hasil sebelumnya dan papan peringkat live di samping.
              </Alert>
            )}

            {mode === 'play' && canPlayNow && activeItem ? (
              <Card variant='outlined' className='rounded-2xl overflow-hidden'>
                <Box className='border-b border-divider p-4 flex flex-wrap items-center justify-between gap-3 bg-actionHover/30'>
                  <div className='flex items-center gap-2'>
                    <Chip
                      size='small'
                      color='primary'
                      label={`Soal ${activeIndex + 1} / ${data.items.length}`}
                      sx={{ fontWeight: 700 }}
                    />
                    <Chip size='small' variant='tonal' label={MODE_LABELS[activeItem.type]} />
                    <Chip size='small' variant='outlined' label={activeItem.language} />
                  </div>

                  <div className='flex items-center gap-2'>
                    <Chip
                      size='small'
                      color='success'
                      variant='tonal'
                      label={`${activeItem.points} Poin`}
                    />
                    {timeLeft !== null && (
                      <Chip
                        size='small'
                        color={timeLeft <= 5 ? 'error' : 'warning'}
                        icon={<i className='tabler-clock text-xs' />}
                        label={`${timeLeft}s`}
                        sx={{ fontWeight: 700 }}
                      />
                    )}
                  </div>
                </Box>

                <LinearProgress
                  variant='determinate'
                  value={((activeIndex + 1) / Math.max(1, data.items.length)) * 100}
                  color='primary'
                />

                <CardContent className='p-6'>
                  <AnimatePresence mode='wait'>
                    <motion.div
                      key={activeItem.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                      className='flex flex-col gap-5'
                    >
                      <div>
                        {activeItem.title && (
                          <Typography variant='caption' color='primary.main' className='font-bold uppercase tracking-wider'>
                            {activeItem.title}
                          </Typography>
                        )}
                        <Typography variant='h5' className='font-bold mt-1 leading-snug'>
                          {activeItem.prompt}
                        </Typography>
                        {activeItem.clue && (
                          <Alert severity='info' icon={<i className='tabler-bulb text-lg' />} className='mt-3 py-1'>
                            <strong>Petunjuk:</strong> {activeItem.clue}
                          </Alert>
                        )}
                      </div>

                      {/* MODE 1: PILIHAN GANDA CEPAT */}
                      {activeItem.type === 'MULTIPLE_CHOICE' && activeItem.choices && (
                        <Grid container spacing={2.5}>
                          {activeItem.choices.map((opt, idx) => {
                            const selected = drafts[activeItem.id]?.selectedOptionId === opt.id
                            const color = opt.color || CHOICE_PALETTE[idx % CHOICE_PALETTE.length]

                            return (
                              <Grid key={opt.id} size={{ xs: 12, sm: 6 }}>
                                <motion.button
                                  type='button'
                                  whileHover={{ scale: 1.015 }}
                                  whileTap={{ scale: 0.985 }}
                                  onClick={() => handleSelectOption(activeItem, opt.id)}
                                  className='w-full text-left rounded-xl p-4 transition-all flex items-center gap-3'
                                  style={{
                                    backgroundColor: selected ? color : `${color}18`,
                                    color: selected ? '#FFFFFF' : 'inherit',
                                    border: `2px solid ${color}`,
                                    boxShadow: selected ? `0 8px 20px ${color}40` : 'none'
                                  }}
                                >
                                  <span
                                    className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-bold text-white'
                                    style={{ backgroundColor: selected ? 'rgba(0,0,0,0.22)' : color }}
                                  >
                                    {CHOICE_SHAPES[idx % CHOICE_SHAPES.length]}
                                  </span>
                                  <span className='font-semibold text-base'>{opt.text}</span>
                                </motion.button>
                              </Grid>
                            )
                          })}
                        </Grid>
                      )}

                      {/* MODE 2: ESSAY AUTO-SCORE */}
                      {activeItem.type === 'ESSAY' && (
                        <Box className='flex flex-col gap-2'>
                          <TextField
                            fullWidth
                            multiline
                            rows={5}
                            label='Tulis Jawaban Essay Anda'
                            placeholder='Sertakan konsep utama & kata kunci penjelasan secara lengkap...'
                            value={drafts[activeItem.id]?.essayText ?? ''}
                            onChange={e => updateDraft(activeItem.id, { essayText: e.target.value })}
                          />
                          <Typography variant='caption' color='text.secondary'>
                            Sistem menilai otomatis berdasarkan rubrik kata kunci; Pegawai/Admin juga dapat meninjau jawaban Anda bila diperlukan.
                          </Typography>
                        </Box>
                      )}

                      {/* MODE 3: WORD_BLANK (LOWERCASE AUTOMATIC) */}
                      {activeItem.type === 'WORD_BLANK' && activeItem.wordBlank && (
                        <Box className='flex flex-col gap-4'>
                          <Box className='rounded-2xl border border-warning/30 bg-warning/5 p-5 text-center'>
                            <Typography variant='caption' color='text.secondary' className='block mb-3'>
                              Lengkapi kata ({activeItem.wordBlank.lengthHint} huruf · Bahasa {activeItem.language})
                            </Typography>
                            <div className='flex flex-wrap justify-center gap-2'>
                              {activeItem.wordBlank.pattern
                                .toLowerCase()
                                .split('')
                                .map((ch, idx) => (
                                  <Box
                                    key={`${ch}-${idx}`}
                                    className='flex h-11 w-10 items-center justify-center rounded-xl border-2 font-bold text-lg'
                                    sx={{
                                      borderColor: ch === '_' ? 'warning.main' : 'primary.main',
                                      bgcolor: ch === '_' ? 'background.paper' : 'primary.main',
                                      color: ch === '_' ? 'text.disabled' : 'primary.contrastText'
                                    }}
                                  >
                                    {ch === ' ' ? '' : ch === '_' ? '_' : ch.toLowerCase()}
                                  </Box>
                                ))}
                            </div>
                          </Box>

                          <TextField
                            fullWidth
                            label='Ketik Kata Jawaban Lengkap (Huruf Kecil)'
                            placeholder='Masukkan jawaban utuh tanpa garis bawah...'
                            value={drafts[activeItem.id]?.wordGuess ?? ''}
                            onChange={e =>
                              updateDraft(activeItem.id, { wordGuess: e.target.value.toLowerCase() })
                            }
                          />
                        </Box>
                      )}

                      {/* MODE 4: CARD FLIP LATIHAN INGATAN */}
                      {activeItem.type === 'CARD_FLIP' && activeItem.cardFlip && (
                        <Box className='flex flex-col gap-4'>
                          <div className='flex flex-wrap items-center justify-between gap-2'>
                            <Chip
                              size='small'
                              variant='tonal'
                              color='info'
                              icon={<i className='tabler-brain text-sm' />}
                              label={`Latihan Ingatan • Kartu Dibalik ${drafts[activeItem.id]?.cardsFlippedCount ?? 0}x`}
                            />
                            {drafts[activeItem.id]?.cardMastered === true && (
                              <Chip size='small' color='success' label='Tercatat Hafal Sempurna!' />
                            )}
                          </div>

                          <Box sx={{ perspective: '1200px' }}>
                            <motion.div
                              onClick={() => handleToggleCardFlip(activeItem.id)}
                              animate={{ rotateY: flippedMap[activeItem.id] ? 180 : 0 }}
                              transition={{ duration: 0.5, type: 'spring', stiffness: 200, damping: 22 }}
                              className='cursor-pointer rounded-2xl border-2 border-primary/40 bg-primary/5 p-8 text-center shadow-sm min-h-[210px] flex items-center justify-center'
                              style={{ transformStyle: 'preserve-3d' }}
                            >
                              <div
                                style={{
                                  transform: flippedMap[activeItem.id] ? 'rotateY(180deg)' : 'none'
                                }}
                              >
                                <Chip
                                  size='small'
                                  color={flippedMap[activeItem.id] ? 'success' : 'primary'}
                                  label={
                                    flippedMap[activeItem.id]
                                      ? 'SISI BELAKANG · JAWABAN & DEFINISI'
                                      : 'SISI DEPAN · COBA INGAT DULU LALU KLIK'
                                  }
                                  className='mb-3'
                                />
                                <Typography variant='h5' className='font-bold leading-relaxed'>
                                  {flippedMap[activeItem.id]
                                    ? activeItem.cardFlip.backText
                                    : activeItem.cardFlip.frontText}
                                </Typography>
                                {!flippedMap[activeItem.id] && activeItem.cardFlip.flipHint && (
                                  <Typography variant='caption' color='text.secondary' className='block mt-2'>
                                    Hint Ingatan: {activeItem.cardFlip.flipHint}
                                  </Typography>
                                )}
                              </div>
                            </motion.div>
                          </Box>

                          <div className='flex flex-wrap items-center justify-center gap-2.5'>
                            <Button
                              variant='outlined'
                              color='secondary'
                              startIcon={<i className='tabler-refresh' />}
                              onClick={() => handleToggleCardFlip(activeItem.id)}
                            >
                              Balik &amp; Uji Lagi
                            </Button>
                            <Button
                              variant={drafts[activeItem.id]?.cardMastered === false ? 'contained' : 'tonal'}
                              color='warning'
                              startIcon={<i className='tabler-repeat' />}
                              onClick={() =>
                                updateDraft(activeItem.id, {
                                  cardMastered: false,
                                  cardsFlippedCount: Math.max(1, drafts[activeItem.id]?.cardsFlippedCount ?? 1)
                                })
                              }
                            >
                              Masih Perlu Diulang (+60%)
                            </Button>
                            <Button
                              variant={drafts[activeItem.id]?.cardMastered === true ? 'contained' : 'tonal'}
                              color='success'
                              startIcon={<i className='tabler-check' />}
                              onClick={() =>
                                updateDraft(activeItem.id, {
                                  cardMastered: true,
                                  cardsFlippedCount: Math.max(1, drafts[activeItem.id]?.cardsFlippedCount ?? 1)
                                })
                              }
                            >
                              Ingat Sempurna! (+100%)
                            </Button>
                          </div>
                        </Box>
                      )}

                      {/* MODE 5: SINGLE SKETCH CANVAS ITEM (MIXED MODE) */}
                      {activeItem.type === 'GARTIC_CONCEPT' && activeItem.gartic && (
                        <GarticCanvasBoard
                          trainingId={arena.trainingId}
                          arenaId={arena.id}
                          promptId={activeItem.id}
                          language={activeItem.language}
                          categoryHint={activeItem.gartic.categoryHint}
                          letterHint={activeItem.gartic.letterHint}
                          revealWord={activeItem.reveal?.garticTargetWord}
                          canDraw={data.canDrawInGartic}
                          activeDataUrl={
                            drafts[activeItem.id]?.drawingSnapshotUrl ?? arena.activeGarticDataUrl
                          }
                          guessValue={drafts[activeItem.id]?.garticGuess ?? ''}
                          onGuessChange={val => updateDraft(activeItem.id, { garticGuess: val })}
                          onCanvasSnapshotChange={url =>
                            updateDraft(activeItem.id, { drawingSnapshotUrl: url })
                          }
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>

                  <Divider className='my-6' />

                  <div className='flex flex-wrap items-center justify-between gap-3'>
                    <Button
                      variant='tonal'
                      color='secondary'
                      disabled={activeIndex === 0}
                      startIcon={<i className='tabler-arrow-left' />}
                      onClick={() => setActiveIndex(prev => Math.max(0, prev - 1))}
                    >
                      Sebelumnya
                    </Button>

                    <div className='flex flex-wrap items-center gap-1.5'>
                      {data.items.map((it, idx) => (
                        <Button
                          key={it.id}
                          size='small'
                          variant={idx === activeIndex ? 'contained' : 'tonal'}
                          color={idx === activeIndex ? 'primary' : 'secondary'}
                          onClick={() => setActiveIndex(idx)}
                          sx={{ minWidth: 34, px: 1 }}
                        >
                          {idx + 1}
                        </Button>
                      ))}
                    </div>

                    {activeIndex < data.items.length - 1 ? (
                      <Button
                        variant='contained'
                        endIcon={<i className='tabler-arrow-right' />}
                        onClick={() => setActiveIndex(prev => Math.min(data.items.length - 1, prev + 1))}
                      >
                        Soal Berikutnya
                      </Button>
                    ) : (
                      <Button
                        variant='contained'
                        color='success'
                        disabled={submitting}
                        startIcon={<i className='tabler-send' />}
                        onClick={() => void handleSubmitQuiz()}
                      >
                        {submitting ? 'Menilai Jawaban...' : 'Selesai & Hitung Skor'}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : (
              /* RESULT SCREEN */
              <Card variant='outlined' className='rounded-2xl'>
                <CardContent className='p-6 flex flex-col gap-5'>
                  {!latestAttempt ? (
                    <Typography variant='body1' color='text.secondary' className='py-10 text-center'>
                      Belum ada hasil percobaan untuk kuis ini.
                    </Typography>
                  ) : (
                    <>
                      <Box className='rounded-2xl border border-primary/20 bg-primary/5 p-5 flex flex-wrap items-center justify-between gap-4'>
                        <div>
                          <Typography variant='caption' color='text.secondary'>
                            Hasil Percobaan Terakhir • Waktu {formatElapsed(latestAttempt.durationSeconds)}
                          </Typography>
                          <Typography variant='h3' color='primary.main' className='font-bold mt-1'>
                            {latestAttempt.percentageScore}%
                            <Typography component='span' variant='h6' color='text.secondary'>
                              {' '}
                              ({latestAttempt.finalScore} / {latestAttempt.maxPossibleScore} Poin)
                            </Typography>
                          </Typography>
                          {latestAttempt.needsReview && (
                            <Chip
                              size='small'
                              color='warning'
                              label='Sebagian Essay menunggu review Pegawai / Admin'
                              className='mt-2'
                            />
                          )}
                        </div>

                        <div className='flex flex-wrap gap-2'>
                          <Chip
                            color='warning'
                            variant='tonal'
                            icon={<i className='tabler-flame' />}
                            label={`${latestAttempt.xpEarned} XP`}
                            sx={{ fontWeight: 700 }}
                          />
                          <Chip
                            color='error'
                            variant='tonal'
                            label={`🔥 Max Streak ${latestAttempt.maxStreak}`}
                            sx={{ fontWeight: 700 }}
                          />
                        </div>
                      </Box>

                      <div className='flex flex-col gap-3'>
                        {latestAttempt.answers.map((ans, idx) => (
                          <Box key={ans.id} className='rounded-xl border border-divider p-4'>
                            <div className='flex flex-wrap items-center justify-between gap-2 mb-2'>
                              <div className='flex items-center gap-2'>
                                <Chip
                                  size='small'
                                  variant='tonal'
                                  color='primary'
                                  label={`#${idx + 1} ${MODE_LABELS[ans.questionType]}`}
                                />
                                {ans.needsReview && (
                                  <Chip size='small' color='warning' label='Perlu Review Manual' />
                                )}
                              </div>
                              <Chip
                                size='small'
                                color={ans.isCorrect ? 'success' : 'secondary'}
                                label={`${ans.finalScore} / ${ans.maxPoints} pts`}
                                sx={{ fontWeight: 700 }}
                              />
                            </div>

                            <Typography variant='subtitle2' className='font-bold'>
                              {ans.prompt}
                            </Typography>

                            {ans.matchedKeywords.length > 0 && (
                              <div className='mt-2 flex flex-wrap gap-1.5'>
                                {ans.matchedKeywords.map(k => (
                                  <Chip
                                    key={k.phrase}
                                    size='small'
                                    color='success'
                                    variant='tonal'
                                    label={`Cocok: "${k.phrase}"`}
                                  />
                                ))}
                              </div>
                            )}

                            {ans.correctInfo?.wordAnswer && (
                              <Typography variant='caption' color='success.main' className='block mt-1.5 font-semibold'>
                                Kata Jawaban Benar: {ans.correctInfo.wordAnswer.toLowerCase()}
                              </Typography>
                            )}
                            {ans.correctInfo?.garticTargetWord && (
                              <Typography variant='caption' color='success.main' className='block mt-1.5 font-semibold'>
                                Istilah Sketsa: {ans.correctInfo.garticTargetWord.toLowerCase()}
                              </Typography>
                            )}
                            {ans.correctInfo?.sampleAnswer && (
                              <Typography variant='caption' color='text.secondary' className='block mt-1.5'>
                                Referensi Jawaban Ideal: {ans.correctInfo.sampleAnswer}
                              </Typography>
                            )}
                            {ans.reviewerNote && (
                              <Alert severity='info' className='mt-2 py-1'>
                                Catatan Penilai: {ans.reviewerNote}
                              </Alert>
                            )}
                          </Box>
                        ))}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}
          </Grid>

          {/* Right Column: Live Global / Training Leaderboard */}
          <Grid size={{ xs: 12, lg: 4 }}>
            <GamificationLeaderboardCard
              trainingId={arena.trainingId}
              defaultScope='TRAINING'
              compact
            />
          </Grid>
        </>
      )}
    </Grid>
  )
}

export default ParticipantQuizRunnerView
