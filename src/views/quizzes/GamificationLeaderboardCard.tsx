'use client'

import { useCallback, useEffect, useState } from 'react'

import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import { motion } from 'framer-motion'

import CustomAvatar from '@core/components/mui/Avatar'
import type { QuizLeaderboardEntryDTO } from '@/services/quiz-arena.service'

type Props = {
  trainingId?: string
  defaultScope?: 'TRAINING' | 'GLOBAL'
  autoRefreshMs?: number
  compact?: boolean
}

const formatDuration = (sec?: number | null) => {
  if (!sec || sec <= 0) return '—'
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return m > 0 ? `${m}m ${s}s` : `${s} dtk`
}

const GamificationLeaderboardCard = ({
  trainingId,
  defaultScope = 'TRAINING',
  autoRefreshMs = 4000,
  compact = false
}: Props) => {
  const [scope, setScope] = useState<'TRAINING' | 'GLOBAL'>(
    trainingId ? defaultScope : 'GLOBAL'
  )
  const [entries, setEntries] = useState<QuizLeaderboardEntryDTO[]>([])
  const [loading, setLoading] = useState(true)

  const fetchLeaderboard = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      params.set('scope', scope)
      if (trainingId) params.set('trainingId', trainingId)
      const res = await fetch(`/api/quizzes/leaderboard?${params.toString()}`, {
        cache: 'no-store'
      })
      const json = await res.json().catch(() => null)
      if (res.ok && json?.success && json?.data) {
        setEntries((json.data.entries as QuizLeaderboardEntryDTO[]) ?? [])
      }
    } finally {
      setLoading(false)
    }
  }, [scope, trainingId])

  useEffect(() => {
    setLoading(true)
    void fetchLeaderboard()
  }, [fetchLeaderboard])

  useEffect(() => {
    if (!autoRefreshMs) return
    const timer = window.setInterval(() => {
      void fetchLeaderboard()
    }, autoRefreshMs)
    return () => window.clearInterval(timer)
  }, [autoRefreshMs, fetchLeaderboard])

  return (
    <Card variant='outlined' className='rounded-2xl'>
      <CardContent className={compact ? 'p-4' : 'p-5'}>
        <div className='flex flex-wrap items-center justify-between gap-3 mb-4'>
          <div className='flex items-center gap-2.5'>
            <CustomAvatar variant='rounded' skin='light' color='warning' size={40}>
              <i className='tabler-trophy text-xl' />
            </CustomAvatar>
            <div>
              <div className='flex items-center gap-2'>
                <Typography variant='h6' className='font-bold'>
                  Papan Peringkat Live
                </Typography>
                <Chip
                  size='small'
                  color='success'
                  variant='tonal'
                  label='REALTIME'
                  sx={{ fontWeight: 700, height: 20, fontSize: '0.68rem' }}
                />
              </div>
              <Typography variant='caption' color='text.secondary'>
                XP, Skor Terbaik, Waktu Pengerjaan &amp; Rekor Streak Api
              </Typography>
            </div>
          </div>

          <div className='flex items-center gap-1.5'>
            {trainingId && (
              <Button
                size='small'
                variant={scope === 'TRAINING' ? 'contained' : 'tonal'}
                color='primary'
                onClick={() => setScope('TRAINING')}
              >
                Pelatihan Ini
              </Button>
            )}
            <Button
              size='small'
              variant={scope === 'GLOBAL' ? 'contained' : 'tonal'}
              color='info'
              onClick={() => setScope('GLOBAL')}
            >
              Global
            </Button>
          </div>
        </div>

        {loading ? (
          <Skeleton variant='rounded' height={180} />
        ) : entries.length === 0 ? (
          <Box className='rounded-xl border border-dashed border-divider py-10 text-center'>
            <Typography variant='body2' color='text.secondary'>
              Belum ada peserta di papan peringkat {scope === 'GLOBAL' ? 'Global' : 'pelatihan ini'}.
            </Typography>
          </Box>
        ) : (
          <div className='flex flex-col gap-2.5'>
            {entries.slice(0, compact ? 10 : 25).map(entry => {
              const medal =
                entry.rank === 1
                  ? '🥇'
                  : entry.rank === 2
                    ? '🥈'
                    : entry.rank === 3
                      ? '🥉'
                      : `#${entry.rank}`

              return (
                <Box
                  key={entry.userId}
                  className='flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 rounded-xl border border-divider px-3.5 py-2.5 transition-colors hover:bg-actionHover/40'
                >
                  <div className='flex items-center gap-3 min-w-0 flex-1'>
                    <Typography
                      variant='subtitle2'
                      className='font-bold w-8 text-center shrink-0'
                    >
                      {medal}
                    </Typography>
                    <Avatar src={entry.avatarUrl || undefined} sx={{ width: 34, height: 34 }}>
                      {entry.fullName.charAt(0)}
                    </Avatar>
                    <div className='min-w-0 flex-1'>
                      <Typography variant='body2' className='font-bold truncate'>
                        {entry.fullName}
                      </Typography>
                      <Typography variant='caption' color='text.secondary' className='block truncate'>
                        {scope === 'GLOBAL' && entry.trainingCode
                          ? `${entry.trainingCode} • `
                          : ''}
                        Skor {entry.bestPercentage}% • Waktu {formatDuration(entry.fastestDurationSec)}
                      </Typography>
                    </div>
                  </div>

                  <div className='flex items-center gap-1.5 shrink-0'>
                    {entry.maxStreak >= 2 && (
                      <motion.div
                        animate={{ scale: [1, 1.08, 1] }}
                        transition={{ repeat: Infinity, duration: 1.8 }}
                      >
                        <Chip
                          size='small'
                          color='error'
                          variant='tonal'
                          label={`🔥 ${entry.maxStreak}`}
                          sx={{ fontWeight: 700 }}
                        />
                      </motion.div>
                    )}
                    <Chip
                      size='small'
                      color='primary'
                      label={`${entry.totalXp} XP`}
                      sx={{ fontWeight: 700 }}
                    />
                  </div>
                </Box>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default GamificationLeaderboardCard
