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
import Skeleton from '@mui/material/Skeleton'
import Box from '@mui/material/Box'

// Component Imports
import CustomAvatar from '@core/components/mui/Avatar'

// Hook Imports
import { useTrainerDashboard } from '@/hooks/trainer/useTrainerDashboard'

const statusColorMap: Record<string, 'primary' | 'success' | 'warning' | 'secondary'> = {
  SCHEDULED: 'primary',
  ONGOING: 'success',
  COMPLETED: 'secondary',
  CANCELLED: 'warning'
}

const statusLabelMap: Record<string, string> = {
  SCHEDULED: 'Terjadwal',
  ONGOING: 'Berlangsung',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan'
}

const formatSessionDate = (dateStr: string) => {
  const date = new Date(dateStr)

  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

const TrainerUpcomingSessions = () => {
  const { data, loading, error } = useTrainerDashboard()

  return (
    <Card className='h-full'>
      <CardHeader
        title='Jadwal Mengajar Terdekat'
        subheader='Sesi aktif & mendatang lintas kelas'
        action={
          <Button component={Link} href='/trainer/schedules' size='small' variant='tonal'>
            Semua Jadwal
          </Button>
        }
      />
      <CardContent className='flex flex-col gap-4'>
        {loading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <Box key={idx} className='flex items-center gap-3'>
              <Skeleton variant='rounded' width={40} height={40} />
              <Box className='flex-1'>
                <Skeleton variant='text' width='80%' height={20} />
                <Skeleton variant='text' width='55%' height={16} />
              </Box>
            </Box>
          ))
        ) : error ? (
          <Typography color='error' variant='body2'>
            {error}
          </Typography>
        ) : !data?.upcomingSessions?.length ? (
          <Box className='text-center py-6'>
            <Typography variant='body2' color='text.secondary'>
              Belum ada jadwal sesi mendatang.
            </Typography>
          </Box>
        ) : (
          data.upcomingSessions.map(session => (
            <Box
              key={session.id}
              className='flex items-start justify-between gap-3 p-3 rounded border border-divider'
            >
              <Box className='flex items-start gap-3 min-is-0'>
                <CustomAvatar
                  variant='rounded'
                  skin='light'
                  color={statusColorMap[session.status] || 'primary'}
                  size={38}
                >
                  <Typography variant='caption' fontWeight={700}>
                    S{session.sessionNumber}
                  </Typography>
                </CustomAvatar>

                <Box className='flex flex-col min-is-0'>
                  <Typography variant='subtitle2' fontWeight={600} noWrap>
                    {session.title}
                  </Typography>
                  <Typography variant='caption' color='text.secondary' noWrap>
                    {session.trainingTitle} ({session.trainingCode})
                  </Typography>
                  <Typography variant='caption' color='text.secondary' className='mt-0.5'>
                    {formatSessionDate(session.sessionDate)}
                    {session.location ? ` • ${session.location}` : ''}
                  </Typography>
                </Box>
              </Box>

              <Box className='flex flex-col items-end gap-1.5 shrink-0'>
                <Chip
                  size='small'
                  variant='tonal'
                  color={statusColorMap[session.status] || 'default'}
                  label={statusLabelMap[session.status] || session.status}
                />
                <Button
                  component={Link}
                  href={`/trainer/trainings/${session.trainingId}`}
                  size='small'
                  variant='text'
                  sx={{ minWidth: 'auto', p: 0, fontSize: '0.75rem' }}
                >
                  Masuk Kelas →
                </Button>
              </Box>
            </Box>
          ))
        )}
      </CardContent>
    </Card>
  )
}

export default TrainerUpcomingSessions
