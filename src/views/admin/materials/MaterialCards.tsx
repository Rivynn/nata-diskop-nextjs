'use client'

// React Imports
import { useMemo } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Skeleton from '@mui/material/Skeleton'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'

// Type Imports
import type { UserDataType } from '@components/card-statistics/HorizontalWithSubtitle'
import type { TrainingProgram } from '@/types/apps/materialTypes'

// Component Imports
import HorizontalWithSubtitle from '@components/card-statistics/HorizontalWithSubtitle'

interface MaterialCardsProps {
  data?: TrainingProgram[] | null
  loading?: boolean
}

const MaterialCards = ({ data = [], loading = false }: MaterialCardsProps) => {
  const list = useMemo(() => data ?? [], [data])

  const cards = useMemo<UserDataType[]>(() => {
    const totalPrograms = list.length

    const allSessions = list.flatMap(item => item.sessions ?? [])
    const totalSessions =
      allSessions.length > 0
        ? allSessions.length
        : list.reduce((acc, item) => acc + (item.totalSessions ?? 0), 0)

    const completedSessions = allSessions.filter(
      s => String(s.status || '').toLowerCase() === 'completed'
    ).length

    const allTopics = allSessions.flatMap(s => s.topics ?? [])
    const learningTopicsCount = allTopics.filter(
      t => String(t.status || '').toLowerCase() !== 'break'
    ).length

    return [
      {
        title: 'Program Pelatihan',
        stats: totalPrograms.toLocaleString('id-ID'),
        avatarIcon: 'tabler-books',
        avatarColor: 'primary',
        trend: 'positive',
        trendNumber: `${list.length}`,
        subtitle: 'Program aktif di silabus'
      },
      {
        title: 'Total Sesi',
        stats: totalSessions.toLocaleString('id-ID'),
        avatarIcon: 'tabler-calendar-event',
        avatarColor: 'info',
        trend: 'positive',
        trendNumber: `${allSessions.length}`,
        subtitle: 'Jadwal sesi pelatihan'
      },
      {
        title: 'Topik Rundown',
        stats: learningTopicsCount.toLocaleString('id-ID'),
        avatarIcon: 'tabler-list-check',
        avatarColor: 'success',
        trend: 'positive',
        trendNumber: `${allTopics.length} total`,
        subtitle: 'Materi agenda per sesi'
      },
      {
        title: 'Sesi Selesai',
        stats: completedSessions.toLocaleString('id-ID'),
        avatarIcon: 'tabler-circle-check',
        avatarColor: 'warning',
        trend: 'positive',
        trendNumber:
          totalSessions > 0
            ? `${Math.round((completedSessions / totalSessions) * 100)}%`
            : '0%',
        subtitle: 'Sesi telah terlaksana'
      }
    ]
  }, [list])

  if (loading && list.length === 0) {
    return (
      <Grid container spacing={6}>
        {[0, 1, 2, 3].map(idx => (
          <Grid key={idx} size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ borderRadius: 2.5 }}>
              <CardContent>
                <Skeleton variant='text' width='55%' height={22} />
                <Skeleton variant='text' width='35%' height={36} />
                <Skeleton variant='text' width='70%' height={18} />
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    )
  }

  return (
    <Grid container spacing={6}>
      {cards.map((item, index) => (
        <Grid key={index} size={{ xs: 12, sm: 6, md: 3 }}>
          <HorizontalWithSubtitle {...item} />
        </Grid>
      ))}
    </Grid>
  )
}

export default MaterialCards
