'use client'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'

// Core & Hook Imports
import CustomAvatar from '@core/components/mui/Avatar'
import type { ThemeColor } from '@core/types'
import { useTrainerCertificates } from '@/hooks/trainer/useTrainerCertificates'

// Component Imports
import TrainerCertificatesTable from './TrainerCertificatesTable'

const TrainerCertificatesView = () => {
  const { certificates, courses, summary, loading, error, refetch } = useTrainerCertificates()

  const cards: Array<{
    title: string
    value: number
    subtitle: string
    icon: string
    color: ThemeColor
  }> = [
    {
      title: 'Total Sertifikat',
      value: summary.total,
      subtitle: 'Semua sertifikat pada kelas Anda',
      icon: 'tabler-certificate',
      color: 'primary'
    },
    {
      title: 'Sudah Terbit',
      value: summary.issued,
      subtitle: 'Sertifikat aktif & sah',
      icon: 'tabler-rosette-discount-check',
      color: 'success'
    },
    {
      title: 'Draft',
      value: summary.draft,
      subtitle: 'Menunggu penerbitan',
      icon: 'tabler-file-pencil',
      color: 'warning'
    },
    {
      title: 'Dicabut',
      value: summary.revoked,
      subtitle: 'Sertifikat dibatalkan',
      icon: 'tabler-certificate-off',
      color: 'error'
    }
  ]

  return (
    <Grid container spacing={6}>
      {error && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            action={
              <Button color='inherit' size='small' onClick={refetch}>
                Muat Ulang
              </Button>
            }
          >
            {error}
          </Alert>
        </Grid>
      )}

      {cards.map((card, index) => (
        <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card sx={{ borderRadius: 2.5 }}>
            <CardContent className='flex items-center justify-between gap-4'>
              <div className='flex flex-col gap-1'>
                <Typography variant='body2' color='text.secondary'>
                  {card.title}
                </Typography>
                <Typography variant='h4' fontWeight={700}>
                  {card.value}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  {card.subtitle}
                </Typography>
              </div>
              <CustomAvatar skin='light' color={card.color} size={46} variant='rounded'>
                <i className={`${card.icon} text-2xl`} />
              </CustomAvatar>
            </CardContent>
          </Card>
        </Grid>
      ))}

      <Grid size={{ xs: 12 }}>
        <TrainerCertificatesTable
          tableData={certificates}
          courses={courses}
          loading={loading}
        />
      </Grid>
    </Grid>
  )
}

export default TrainerCertificatesView
