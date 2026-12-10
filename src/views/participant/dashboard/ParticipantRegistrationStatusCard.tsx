'use client'

import Link from 'next/link'

import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'

import { useParticipantDashboard } from '@/hooks/participant/useParticipantDashboard'

const statusMeta: Record<
  string,
  { label: string; color: 'warning' | 'success' | 'error' | 'info' | 'secondary' }
> = {
  PENDING: { label: 'Menunggu ACC Admin', color: 'warning' },
  WAITLISTED: { label: 'Daftar Tunggu', color: 'info' },
  APPROVED: { label: 'Sudah Di-ACC', color: 'success' },
  REJECTED: { label: 'Belum Disetujui', color: 'error' },
  CANCELLED: { label: 'Dibatalkan', color: 'secondary' }
}

const ParticipantRegistrationStatusCard = () => {
  const { data, loading } = useParticipantDashboard()

  const reg = data.activeRegistration
  const badge = reg ? statusMeta[reg.status] ?? { label: reg.status, color: 'info' as const } : null

  return (
    <Card className='h-full flex flex-col'>
      <CardHeader
        title='Status Pendaftaran'
        subheader='Pantau proses verifikasi & ACC admin'
        action={
          <Button component={Link} href='/participant/registrations' size='small' variant='tonal'>
            Lihat Semua
          </Button>
        }
      />
      <CardContent className='flex-1 flex flex-col justify-between gap-4'>
        {loading ? (
          <div className='flex justify-center items-center flex-1 py-6'>
            <CircularProgress size={28} />
          </div>
        ) : reg && badge ? (
          <>
            <div className='flex flex-col gap-2.5'>
              <div className='flex items-center justify-between gap-2'>
                <Typography variant='caption' color='text.secondary' className='font-medium'>
                  {reg.registrationCode}
                </Typography>
                <Chip size='small' variant='tonal' color={badge.color} label={badge.label} />
              </div>
              <Typography variant='h6' className='font-semibold'>
                {reg.trainingTitle}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                {reg.status === 'APPROVED'
                  ? 'Pendaftaran kamu sudah di-ACC. Silakan masuk ke workspace kelas.'
                  : reg.status === 'REJECTED'
                    ? reg.rejectionReason || 'Pendaftaran belum disetujui admin/pegawai.'
                    : 'Pengajuan sedang diperiksa oleh admin/pegawai.'}
              </Typography>
              {reg.reviewedByName && (
                <Typography variant='caption' color='text.secondary'>
                  Diperiksa oleh: {reg.reviewedByName}
                </Typography>
              )}
            </div>

            {reg.status === 'APPROVED' && (
              <Button
                component={Link}
                href={`/participant/trainings/${reg.trainingId}`}
                variant='contained'
                size='small'
              >
                Masuk Kelas
              </Button>
            )}
          </>
        ) : (
          <div className='flex items-center gap-3.5 py-2'>
            <CustomAvatar skin='light' variant='rounded' size={44} color='secondary'>
              <i className='tabler-file-off text-[22px]' />
            </CustomAvatar>
            <div>
              <Typography variant='body2' className='font-medium' color='text.primary'>
                Belum ada pendaftaran aktif
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Pilih pelatihan yang tersedia untuk mulai mendaftar.
              </Typography>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default ParticipantRegistrationStatusCard
