'use client'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import type { ParticipantHistoryPayload } from '@/services/participant/participantHistory.service'

type Props = {
  summary: ParticipantHistoryPayload['summary']
}

const HistorySummaryCards = ({ summary }: Props) => {
  const cards = [
    {
      title: 'Total Riwayat',
      value: summary.totalCompleted.toLocaleString('id-ID'),
      caption: 'Kelas yang tercatat',
      icon: 'tabler-history',
      color: 'primary' as const
    },
    {
      title: 'Lulus / Tuntas',
      value: summary.passedCount.toLocaleString('id-ID'),
      caption: 'Memenuhi kelulusan',
      icon: 'tabler-award',
      color: 'success' as const
    },
    {
      title: 'Sertifikat Terbit',
      value: summary.certificatesIssued.toLocaleString('id-ID'),
      caption: 'Siap diunduh peserta',
      icon: 'tabler-certificate',
      color: 'info' as const
    },
    {
      title: 'Rata-rata Nilai',
      value: summary.averageScore !== null ? String(summary.averageScore) : '-',
      caption: 'Akumulasi evaluasi',
      icon: 'tabler-chart-bar',
      color: 'warning' as const
    }
  ]

  return (
    <Grid container spacing={4}>
      {cards.map(card => (
        <Grid key={card.title} size={{ xs: 6, lg: 3 }}>
          <Card className='ph-stat-card h-full'>
            <CardContent className='flex items-start justify-between gap-3 py-4 px-5'>
              <div className='flex flex-col gap-1 min-w-0'>
                <Typography variant='caption' color='text.secondary' className='font-medium'>
                  {card.title}
                </Typography>
                <Typography
                  variant='h4'
                  className='font-bold'
                  sx={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {card.value}
                </Typography>
                <Typography variant='caption' color='text.secondary' className='truncate'>
                  {card.caption}
                </Typography>
              </div>

              <CustomAvatar skin='light' variant='rounded' size={40} color={card.color}>
                <i className={`${card.icon} text-[21px]`} />
              </CustomAvatar>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  )
}

export default HistorySummaryCards
