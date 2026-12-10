'use client'

import Link from 'next/link'

import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'

import { useParticipantDashboard } from '@/hooks/participant/useParticipantDashboard'

const ParticipantWelcomeCard = () => {
  const { data, loading } = useParticipantDashboard()

  if (loading) {
    return (
      <Card>
        <CardContent className='flex justify-center items-center min-bs-[220px]'>
          <CircularProgress />
        </CardContent>
      </Card>
    )
  }

  const hasPendingRegistration = Boolean(
    data.activeRegistration && ['PENDING', 'WAITLISTED'].includes(data.activeRegistration.status)
  )

  return (
    <Card>
      <CardContent className='flex flex-col gap-6 p-6'>
        {/* Header Sambutan */}
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div className='flex items-center gap-4'>
            <CustomAvatar skin='light' variant='rounded' size={48} color='primary'>
              <i className='tabler-user text-[26px]' />
            </CustomAvatar>
            <div>
              <Typography variant='h5' className='font-semibold'>
                Halo, {data.userName} 👋
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Pantau status pendaftaran, jadwal sesi, dan sertifikat kamu di sini.
              </Typography>
            </div>
          </div>

          <Button
            component={Link}
            href='/participant/catalog'
            variant='contained'
            disabled={!data.profileCompletion.isComplete || hasPendingRegistration}
            startIcon={<i className='tabler-compass' />}
          >
            Cari Pelatihan
          </Button>
        </div>

        {/* Strip Kelengkapan Biodata -> Link ke /participant/profile */}
        <div className='flex flex-col gap-3 rounded-lg border border-divider bg-actionHover/60 p-4'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div className='flex items-center gap-2.5'>
              <Typography variant='subtitle1' className='font-semibold'>
                Kelengkapan Biodata
              </Typography>
              <Chip
                size='small'
                variant='tonal'
                color={data.profileCompletion.isComplete ? 'success' : 'warning'}
                label={
                  data.profileCompletion.isComplete
                    ? 'Siap Mendaftar'
                    : `${data.profileCompletion.percentage}% Lengkap`
                }
              />
            </div>

            <Button
              component={Link}
              href='/participant/profile'
              size='small'
              variant={data.profileCompletion.isComplete ? 'tonal' : 'contained'}
              color={data.profileCompletion.isComplete ? 'primary' : 'warning'}
              startIcon={<i className='tabler-user-edit' />}
            >
              {data.profileCompletion.isComplete ? 'Ubah Biodata' : 'Lengkapi Biodata'}
            </Button>
          </div>

          <LinearProgress
            variant='determinate'
            value={data.profileCompletion.percentage}
            color={data.profileCompletion.isComplete ? 'success' : 'warning'}
            className='bs-2 rounded-full'
          />

          <Typography variant='body2' color='text.secondary'>
            {data.profileCompletion.isComplete
              ? 'Biodata sudah lengkap. Kamu sudah bisa mengajukan pendaftaran pelatihan.'
              : `Lengkapi data sebelum mendaftar: ${
                data.profileCompletion.missingFields.length > 0
                  ? data.profileCompletion.missingFields.join(', ')
                  : 'NIK, No. HP, Pendidikan, dan Alamat'
              }.`}
          </Typography>
        </div>

        <Divider />

        {/* Statistik Ringkas */}
        <Grid container spacing={5}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <div className='flex items-center gap-4'>
              <CustomAvatar variant='rounded' skin='light' size={48} color='primary'>
                <i className='tabler-school text-[24px]' />
              </CustomAvatar>
              <div>
                <Typography variant='body2' color='text.secondary'>
                  Pelatihan Aktif
                </Typography>
                <Typography variant='h5' className='font-semibold'>
                  {data.stats.activeTrainingsCount}
                </Typography>
              </div>
            </div>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <div className='flex items-center gap-4'>
              <CustomAvatar variant='rounded' skin='light' size={48} color='success'>
                <i className='tabler-checks text-[24px]' />
              </CustomAvatar>
              <div>
                <Typography variant='body2' color='text.secondary'>
                  Pelatihan Selesai
                </Typography>
                <Typography variant='h5' className='font-semibold'>
                  {data.stats.completedTrainingsCount}
                </Typography>
              </div>
            </div>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <div className='flex items-center gap-4'>
              <CustomAvatar variant='rounded' skin='light' size={48} color='info'>
                <i className='tabler-certificate text-[24px]' />
              </CustomAvatar>
              <div>
                <Typography variant='body2' color='text.secondary'>
                  Sertifikat Terbit
                </Typography>
                <Typography variant='h5' className='font-semibold'>
                  {data.stats.certificatesCount}
                </Typography>
              </div>
            </div>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default ParticipantWelcomeCard
