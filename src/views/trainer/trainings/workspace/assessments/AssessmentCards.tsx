'use client'

import Grid from '@mui/material/Grid2'
import type { UserDataType } from '@components/card-statistics/HorizontalWithSubtitle'
import HorizontalWithSubtitle from '@components/card-statistics/HorizontalWithSubtitle'
import type { TrainerTrainingAssessmentPayload } from '@/services/trainer/training-assessments.service'

type Props = {
  stats: TrainerTrainingAssessmentPayload['stats']
  passingScore?: number
}

const AssessmentCards = ({ stats, passingScore = 75 }: Props) => {
  const cards: UserDataType[] = [
    {
      title: 'Total Peserta',
      stats: String(stats.totalParticipants),
      avatarIcon: 'tabler-users',
      avatarColor: 'primary',
      trend: 'positive',
      trendNumber: `KKM ${passingScore}`,
      subtitle: 'Peserta pelatihan ini'
    },
    {
      title: 'Belum Dinilai',
      stats: String(stats.pendingCount),
      avatarIcon: 'tabler-clock',
      avatarColor: 'warning',
      trend: stats.pendingCount > 0 ? 'negative' : 'positive',
      trendNumber: `${stats.pendingCount}`,
      subtitle: 'Menunggu input nilai pelatih'
    },
    {
      title: 'Sudah Dinilai',
      stats: String(stats.assessedCount),
      avatarIcon: 'tabler-checks',
      avatarColor: 'info',
      trend: 'positive',
      trendNumber: `${stats.passedCount} lulus`,
      subtitle: 'Tercatat pada rekap nilai'
    },
    {
      title: 'Rata-rata Nilai',
      stats: String(stats.averageScore),
      avatarIcon: 'tabler-chart-bar',
      avatarColor: 'success',
      trend: stats.averageScore >= passingScore ? 'positive' : 'negative',
      trendNumber: stats.averageScore >= passingScore ? 'Tercapai' : 'Di bawah KKM',
      subtitle: 'Rata-rata nilai akhir kelas'
    }
  ]

  return (
    <Grid container spacing={6}>
      {cards.map((item, i) => (
        <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
          <HorizontalWithSubtitle {...item} />
        </Grid>
      ))}
    </Grid>
  )
}

export default AssessmentCards
