'use client'

// Next Imports
import Link from 'next/link'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import Rating from '@mui/material/Rating'
import Skeleton from '@mui/material/Skeleton'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'

// Component Imports
import CustomAvatar from '@core/components/mui/Avatar'

// Hook Imports
import { useTrainerDashboard } from '@/hooks/trainer/useTrainerDashboard'

const formatReviewDate = (dateStr: string) => {
  const date = new Date(dateStr)

  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date)
}

const TrainerRatingOverview = () => {
  const { data, loading, error } = useTrainerDashboard()

  return (
    <Card className='h-full'>
      <CardHeader
        title='Rating & Evaluasi'
        subheader='Ulasan & penilaian kinerja mengajar'
        action={
          <Button component={Link} href='/trainer/evaluations' size='small' variant='tonal'>
            Detail
          </Button>
        }
      />
      <CardContent className='flex flex-col gap-4'>
        {loading ? (
          <Box className='flex flex-col gap-3'>
            <Skeleton variant='rounded' height={72} />
            <Skeleton variant='rounded' height={64} />
            <Skeleton variant='rounded' height={64} />
          </Box>
        ) : error ? (
          <Typography color='error' variant='body2'>
            {error}
          </Typography>
        ) : !data ? (
          <Typography variant='body2' color='text.secondary'>
            Data evaluasi belum tersedia.
          </Typography>
        ) : (
          <>
            {/* Ringkasan Skor Rating */}
            <Box className='flex items-center justify-between gap-3 p-3 rounded border border-divider'>
              <Box className='flex items-center gap-3'>
                <CustomAvatar variant='rounded' skin='light' color='warning' size={46}>
                  <i className='tabler-star-filled text-xl' />
                </CustomAvatar>
                <Box>
                  <Box className='flex items-baseline gap-1.5'>
                    <Typography variant='h4' fontWeight={700}>
                      {data.trainer.rating.toFixed(1)}
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      / 5.0
                    </Typography>
                  </Box>
                  <Rating value={data.trainer.rating} precision={0.1} readOnly size='small' />
                </Box>
              </Box>

              <Chip
                size='small'
                variant='tonal'
                color='warning'
                label={`${data.trainer.totalReviews} Ulasan`}
              />
            </Box>

            <Divider />

            {/* Daftar Ulasan Terbaru */}
            {!data.recentRatings?.length ? (
              <Box className='text-center py-4'>
                <Typography variant='body2' color='text.secondary'>
                  Belum ada ulasan terbaru yang tampil.
                </Typography>
              </Box>
            ) : (
              <Box className='flex flex-col gap-3'>
                {data.recentRatings.slice(0, 3).map(item => (
                  <Box key={item.id} className='flex flex-col gap-1 p-2.5 rounded bg-actionHover'>
                    <Box className='flex items-center justify-between gap-2'>
                      <Typography variant='subtitle2' fontWeight={600} noWrap>
                        {item.reviewerName || 'Peserta Pelatihan'}
                      </Typography>
                      <Typography variant='caption' color='text.secondary' className='shrink-0'>
                        {formatReviewDate(item.createdAt)}
                      </Typography>
                    </Box>

                    <Box className='flex items-center gap-2'>
                      <Rating value={item.rating} readOnly size='small' />
                      {item.trainingTitle && (
                        <Typography variant='caption' color='text.secondary' noWrap>
                          • {item.trainingTitle}
                        </Typography>
                      )}
                    </Box>

                    {item.comment && (
                      <Typography variant='body2' color='text.secondary' className='line-clamp-2'>
                        {item.comment}
                      </Typography>
                    )}
                  </Box>
                ))}
              </Box>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

export default TrainerRatingOverview
