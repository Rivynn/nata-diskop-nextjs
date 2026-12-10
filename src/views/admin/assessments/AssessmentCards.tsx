import Grid from '@mui/material/Grid2'

import type { UserDataType } from '@components/card-statistics/HorizontalWithSubtitle'
import HorizontalWithSubtitle from '@components/card-statistics/HorizontalWithSubtitle'
import type { AssessmentStats } from '@/hooks/assessment/useAssessment'

type AssessmentCardsProps = {
  stats: AssessmentStats
}

const AssessmentCards = ({ stats }: AssessmentCardsProps) => {
  const cards: UserDataType[] = [
    {
      title: 'Total Pelatihan',
      stats: String(stats.totalTrainings),
      avatarIcon: 'tabler-book',
      avatarColor: 'primary',
      trend: 'positive',
      trendNumber: '0',
      subtitle: 'Program dengan data penilaian'
    },
    {
      title: 'Total Peserta',
      stats: String(stats.totalParticipants),
      avatarIcon: 'tabler-users',
      avatarColor: 'info',
      trend: 'neutral',
      trendNumber: '0%',
      subtitle: 'Terdaftar pada rekap nilai'
    },
    {
      title: 'Menunggu Dinilai',
      stats: String(stats.pendingCount),
      avatarIcon: 'tabler-clock',
      avatarColor: 'warning',
      trend: 'negative',
      trendNumber: '0%',
      subtitle: 'Butuh tindakan segera'
    },
    {
      title: 'Selesai Dinilai',
      stats: String(stats.assessedCount),
      avatarIcon: 'tabler-checks',
      avatarColor: 'success',
      trend: 'positive',
      trendNumber: '0%',
      subtitle: 'Peserta sudah dinilai'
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
