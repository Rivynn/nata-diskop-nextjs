'use client'

import Grid from '@mui/material/Grid2'

import InstructorStats from '@components/card-statistics/InstructorStats'
import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

type Props = {
  detailsState?: UseInstructorDetailsReturn
}

const InstructorStatisticsCard = ({ detailsState }: Props) => {
  const stats = detailsState?.detail?.stats

  const instructorStatData = [
    {
      title: 'Pelatihan',
      avatarIcon: 'tabler-school',
      color: 'primary' as const,
      stats: String(stats?.totalTrainings ?? 0),
      content: 'program',
      description: 'Pelatihan yang telah ditangani'
    },
    {
      title: 'Peserta',
      avatarIcon: 'tabler-users',
      color: 'info' as const,
      stats: String(stats?.totalParticipants ?? 0),
      content: 'peserta',
      description: 'Total peserta yang telah dilatih'
    },
    {
      title: 'Rating',
      avatarIcon: 'tabler-star-filled',
      color: 'warning' as const,
      stats: (stats?.rating ?? 0).toFixed(1),
      content: '/ 5.0',
      description: 'Rata-rata evaluasi peserta'
    },
    {
      title: 'Evaluasi',
      avatarIcon: 'tabler-message-star',
      color: 'success' as const,
      stats: String(stats?.totalReviews ?? 0),
      content: 'evaluasi',
      description: 'Total evaluasi yang diterima'
    }
  ]

  return (
    <Grid container spacing={6}>
      {instructorStatData.map((item, index) => (
        <Grid size={{ xs: 12, sm: 6 }} key={index}>
          <InstructorStats {...item} />
        </Grid>
      ))}
    </Grid>
  )
}

export default InstructorStatisticsCard
