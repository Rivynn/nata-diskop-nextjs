'use client'

import { useCallback, useEffect, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Grid from '@mui/material/Grid2'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import type { QuizQuestionType } from '@/generated/prisma/client'
import type { ParticipantQuizArenaSummaryDTO } from '@/services/quiz-arena.service'
import GamificationLeaderboardCard from '@/views/quizzes/GamificationLeaderboardCard'

type Props = {
  trainingId: string
}

const MODE_LABELS: Record<QuizQuestionType, string> = {
  MULTIPLE_CHOICE: 'PG Cepat',
  ESSAY: 'Essay Auto',
  WORD_BLANK: 'Tebak co_n___',
  CARD_FLIP: 'Card Flip Memori',
  GARTIC_CONCEPT: 'Arena Sketsa'
}

const ParticipantQuizzesView = ({ trainingId }: Props) => {
  const [data, setData] = useState<{
    training: { id: string; code: string; title: string }
    quizzes: ParticipantQuizArenaSummaryDTO[]
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadQuizzes = useCallback(async () => {
    if (!trainingId) return
    try {
      setLoading(true)
      setError(null)
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes`,
        { cache: 'no-store' }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memuat daftar kuis & arena.')
      }
      setData(json.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat kuis.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    void loadQuizzes()
  }, [loadQuizzes])

  if (loading && !data) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={140} />
        </Grid>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Skeleton variant='rounded' height={300} />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Skeleton variant='rounded' height={300} />
        </Grid>
      </Grid>
    )
  }

  if (error || !data) {
    return (
      <Alert
        severity='error'
        action={
          <Button color='inherit' size='small' onClick={() => void loadQuizzes()}>
            Muat Ulang
          </Button>
        }
      >
        {error || 'Gagal memuat kuis pelatihan.'}
      </Alert>
    )
  }

  const learningBase = `/participant/trainings/${data.training.id}/learning`
  const openCount = data.quizzes.filter(q => q.status === 'OPEN').length
  const totalXp = data.quizzes.reduce((s, q) => s + q.myTotalXp, 0)

  return (
    <Grid container spacing={6}>
      {/* Hero Banner */}
      <Grid size={{ xs: 12 }}>
        <Card className='overflow-hidden border shadow-none'>
          <Box
            className='p-6'
            sx={{
              background:
                'linear-gradient(125deg, var(--mui-palette-primary-lightOpacity) 0%, var(--mui-palette-warning-lightOpacity) 55%, var(--mui-palette-background-paper) 100%)'
            }}
          >
            <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
              <div>
                <div className='flex flex-wrap items-center gap-2 mb-2'>
                  <Chip size='small' color='primary' label={data.training.code} />
                  <Chip size='small' variant='tonal' color='success' label={`${openCount} Arena Terbuka`} />
                  <Chip
                    size='small'
                    variant='tonal'
                    color='warning'
                    icon={<i className='tabler-flame text-sm' />}
                    label={`${totalXp} Total XP`}
                  />
                </div>
                <Typography variant='h4' className='font-bold'>
                  Kuis Evaluasi &amp; Arena Interaktif
                </Typography>
                <Typography variant='body2' color='text.secondary' className='mt-1'>
                  {data.training.title} • PG Cepat, Essay Auto-Score, Tebak Huruf co_n___, Card Flip Memori, dan Room Mabar Sketsa Konsep ID/EN.
                </Typography>
              </div>

              <Button
                component={Link}
                href={learningBase}
                variant='tonal'
                color='secondary'
                startIcon={<i className='tabler-arrow-left' />}
              >
                Ruang Belajar
              </Button>
            </div>
          </Box>
        </Card>
      </Grid>

      {/* Left: Daftar Kuis & Arena */}
      <Grid size={{ xs: 12, lg: 8 }}>
        {data.quizzes.length === 0 ? (
          <Card variant='outlined' className='rounded-2xl'>
            <CardContent className='py-14 text-center flex flex-col items-center gap-2'>
              <CustomAvatar variant='rounded' skin='light' color='primary' size={52}>
                <i className='tabler-device-gamepad-2 text-2xl' />
              </CustomAvatar>
              <Typography variant='h6' className='font-bold'>
                Belum Ada Kuis atau Arena Interaktif
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Kuis &amp; Arena yang dibuka oleh Pegawai atau Admin akan tampil di sini.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <div className='flex flex-col gap-4'>
            {data.quizzes.map(quiz => {
              const isFun = quiz.category === 'FUN_ARENA'
              const isLocked = quiz.status === 'LOCKED'
              const targetHref = `${learningBase}/quizzes/${quiz.id}`

              return (
                <Card
                  key={quiz.id}
                  variant='outlined'
                  className='overflow-hidden rounded-2xl transition-all hover:shadow-md'
                  sx={{
                    borderLeftWidth: 5,
                    borderLeftColor: isFun
                      ? 'var(--mui-palette-warning-main)'
                      : 'var(--mui-palette-primary-main)'
                  }}
                >
                  <CardActionArea component={Link} href={targetHref} className='p-5'>
                    <div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
                      <div className='flex items-start gap-4 min-w-0 flex-1'>
                        <CustomAvatar
                          variant='rounded'
                          skin={isFun ? 'filled' : 'light'}
                          color={isFun ? 'warning' : 'primary'}
                          size={48}
                          className='shrink-0'
                        >
                          <i
                            className={
                              quiz.hasGartic
                                ? 'tabler-palette text-2xl'
                                : isFun
                                  ? 'tabler-sparkles text-2xl'
                                  : 'tabler-device-gamepad-2 text-2xl'
                            }
                          />
                        </CustomAvatar>

                        <div className='min-w-0 flex-1'>
                          <div className='flex flex-wrap items-center gap-2 mb-1.5'>
                            <Chip
                              size='small'
                              variant='filled'
                              color={isFun ? 'warning' : 'primary'}
                              label={isFun ? 'FUN ARENA · XP' : 'EVALUASI NILAI'}
                              sx={{ fontWeight: 700 }}
                            />
                            <Chip
                              size='small'
                              variant='tonal'
                              color={isLocked ? 'error' : 'success'}
                              icon={
                                <i
                                  className={isLocked ? 'tabler-lock text-xs' : 'tabler-lock-open text-xs'}
                                />
                              }
                              label={isLocked ? 'Terkunci' : 'Terbuka (OPEN)'}
                            />
                            <Chip
                              size='small'
                              variant='tonal'
                              color='info'
                              label={
                                quiz.questionModePolicy === 'CONSISTENT' && quiz.consistentType
                                  ? `Fokus: ${MODE_LABELS[quiz.consistentType]}`
                                  : 'Campuran Mode'
                              }
                            />
                            <Chip
                              size='small'
                              variant='outlined'
                              label={quiz.questionOrder === 'RANDOM' ? 'Urutan Acak' : 'Berurutan'}
                            />
                          </div>

                          <Typography variant='h6' className='font-bold leading-snug'>
                            {quiz.title}
                          </Typography>

                          {quiz.description && (
                            <Typography variant='body2' color='text.secondary' className='mt-1 line-clamp-1'>
                              {quiz.description}
                            </Typography>
                          )}

                          <div className='mt-2.5 flex flex-wrap items-center gap-1.5'>
                            <Chip size='small' variant='tonal' label={`${quiz.itemsCount} Soal`} />
                            <Chip size='small' variant='outlined' label={quiz.language} />
                            {quiz.hasGartic && (
                              <Chip size='small' color='error' variant='tonal' label='Mabar Real-Time Room' />
                            )}
                          </div>
                        </div>
                      </div>

                      <div className='flex md:flex-col items-center md:items-end justify-between gap-2 shrink-0 border-t md:border-t-0 border-divider pt-3 md:pt-0'>
                        {quiz.myBestPercentage !== null ? (
                          <div className='flex items-center gap-2'>
                            <Chip
                              size='small'
                              color='success'
                              label={`Skor: ${quiz.myBestPercentage}%`}
                              sx={{ fontWeight: 700 }}
                            />
                            <Chip
                              size='small'
                              variant='tonal'
                              color='warning'
                              label={`🔥 ${quiz.myTotalXp} XP`}
                            />
                          </div>
                        ) : (
                          <Chip
                            size='small'
                            variant='tonal'
                            color='secondary'
                            label='Belum Dikerjakan'
                          />
                        )}

                        <Typography
                          variant='caption'
                          color={isFun ? 'warning.main' : 'primary.main'}
                          className='font-bold flex items-center gap-1'
                        >
                          {isLocked ? 'Lihat Hasil & Peringkat' : quiz.hasGartic ? 'Masuk Lobby Room' : 'Kerjakan Sekarang'}
                          <i className='tabler-chevron-right text-base' />
                        </Typography>
                      </div>
                    </div>
                  </CardActionArea>
                </Card>
              )
            })}
          </div>
        )}
      </Grid>

      {/* Right: Live Leaderboard Pelatihan & Global */}
      <Grid size={{ xs: 12, lg: 4 }}>
        <GamificationLeaderboardCard trainingId={data.training.id} defaultScope='TRAINING' compact />
      </Grid>
    </Grid>
  )
}

export default ParticipantQuizzesView
