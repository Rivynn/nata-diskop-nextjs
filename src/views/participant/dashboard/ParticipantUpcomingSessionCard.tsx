'use client'

import Link from 'next/link'

import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'

import { useParticipantDashboard } from '@/hooks/participant/useParticipantDashboard'

const ParticipantUpcomingSessionCard = () => {
  const { data, loading } = useParticipantDashboard()
  const session = data.upcomingSession

  return (
    <Card className='h-full flex flex-col'>
      <CardHeader
        title='Jadwal Terdekat'
        subheader='Sesi pelatihan yang akan datang'
      />
      <CardContent className='flex-1 flex flex-col justify-between gap-4'>
        {loading ? (
          <div className='flex justify-center items-center flex-1 py-6'>
            <CircularProgress size={28} />
          </div>
        ) : session ? (
          <>
            <div className='flex flex-col gap-3'>
              <Typography variant='caption' color='primary.main' className='font-semibold'>
                {session.trainingTitle}
              </Typography>
              <Typography variant='h6' className='font-semibold'>
                Sesi {session.sessionNumber}: {session.title}
              </Typography>
              <div className='flex flex-wrap gap-4'>
                <div className='flex items-center gap-2.5'>
                  <CustomAvatar skin='light' variant='rounded' size={36} color='primary'>
                    <i className='tabler-calendar text-[18px]' />
                  </CustomAvatar>
                  <div>
                    <Typography variant='caption' color='text.secondary'>
                      Waktu
                    </Typography>
                    <Typography variant='body2' className='font-medium'>
                      {new Date(session.sessionDate).toLocaleString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      })}
                    </Typography>
                  </div>
                </div>

                {session.location && (
                  <div className='flex items-center gap-2.5'>
                    <CustomAvatar skin='light' variant='rounded' size={36} color='info'>
                      <i className='tabler-map-pin text-[18px]' />
                    </CustomAvatar>
                    <div>
                      <Typography variant='caption' color='text.secondary'>
                        Lokasi
                      </Typography>
                      <Typography variant='body2' className='font-medium'>
                        {session.location}
                      </Typography>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <Button
              component={Link}
              href={`/participant/trainings/${session.trainingId}`}
              variant='tonal'
              size='small'
            >
              Buka Kelas
            </Button>
          </>
        ) : (
          <div className='flex items-center gap-3.5 py-2'>
            <CustomAvatar skin='light' variant='rounded' size={44} color='secondary'>
              <i className='tabler-calendar-off text-[22px]' />
            </CustomAvatar>
            <div>
              <Typography variant='body2' className='font-medium' color='text.primary'>
                Belum ada jadwal sesi terdekat
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Jadwal sesi akan muncul saat kelas dimulai.
              </Typography>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default ParticipantUpcomingSessionCard
