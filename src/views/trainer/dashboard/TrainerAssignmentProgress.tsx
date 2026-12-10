'use client'

// Next Imports
import Link from 'next/link'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'

// Component Imports
import CustomAvatar from '@core/components/mui/Avatar'

// Hook Imports
import { useTrainerDashboard } from '@/hooks/trainer/useTrainerDashboard'

const TrainerAssignmentProgress = () => {
  const { data, loading, error } = useTrainerDashboard()

  return (
    <Card className='h-full'>
      <CardHeader
        title='Progres Sesi & Kelas'
        subheader='Persentase penyelesaian sesi per pelatihan yang diampu'
        action={
          <Button component={Link} href='/trainer/trainings' size='small' variant='tonal'>
            Semua Kelas
          </Button>
        }
      />
      <CardContent className='flex flex-col gap-4'>
        {loading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <Box key={idx} className='flex flex-col gap-1.5'>
              <Skeleton variant='text' width='75%' height={20} />
              <Skeleton variant='rounded' height={8} />
            </Box>
          ))
        ) : error ? (
          <Typography color='error' variant='body2'>
            {error}
          </Typography>
        ) : !data?.courses?.length ? (
          <Box className='text-center py-6'>
            <Typography variant='body2' color='text.secondary'>
              Belum ada kelas pelatihan yang tercatat.
            </Typography>
          </Box>
        ) : (
          data.courses.slice(0, 5).map(course => {
            const percent =
              course.totalSessions > 0
                ? Math.round((course.completedSessions / course.totalSessions) * 100)
                : 0

            const isHead = course.role === 'HEAD' || course.isLead

            return (
              <Box
                key={course.id}
                className='flex flex-col gap-2 p-3 rounded border border-divider'
              >
                <Box className='flex items-center justify-between gap-2'>
                  <Box className='flex items-center gap-2.5 min-is-0'>
                    <CustomAvatar
                      variant='rounded'
                      skin='light'
                      color={isHead ? 'primary' : 'info'}
                      size={36}
                    >
                      <i className={isHead ? 'tabler-crown text-base' : 'tabler-chalkboard text-base'} />
                    </CustomAvatar>

                    <Box className='min-is-0'>
                      <Typography
                        component={Link}
                        href={`/trainer/trainings/${course.id}`}
                        variant='subtitle2'
                        fontWeight={600}
                        noWrap
                        sx={{
                          textDecoration: 'none',
                          color: 'text.primary',
                          '&:hover': { color: 'primary.main' }
                        }}
                      >
                        {course.title}
                      </Typography>
                      <Typography variant='caption' color='text.secondary' component='div'>
                        {isHead ? 'Pelatih Utama' : 'Pelatih Pembantu'} • {course.completedSessions}/
                        {course.totalSessions} sesi selesai • {course.participantCount} peserta
                      </Typography>
                    </Box>
                  </Box>

                  <Chip
                    size='small'
                    variant='tonal'
                    color={percent === 100 ? 'success' : 'primary'}
                    label={`${percent}%`}
                  />
                </Box>

                <LinearProgress
                  variant='determinate'
                  value={percent}
                  color={percent === 100 ? 'success' : 'primary'}
                  sx={{ height: 6, borderRadius: 4 }}
                />
              </Box>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}

export default TrainerAssignmentProgress
