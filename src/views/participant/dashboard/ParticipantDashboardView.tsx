'use client'

import { useMemo, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import LinearProgress from '@mui/material/LinearProgress'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'

import {
  useParticipantDashboard,
  type ParticipantTrainingRow
} from '@/hooks/participant/useParticipantDashboard'
import CompleteBiodataModal from './CompleteBiodataModal'

import tableStyles from '@core/styles/table.module.css'

const statusMeta: Record<
  string,
  { label: string; color: 'warning' | 'success' | 'error' | 'info' | 'secondary' }
> = {
  PENDING: { label: 'Menunggu ACC Admin', color: 'warning' },
  WAITLISTED: { label: 'Daftar Tunggu', color: 'info' },
  APPROVED: { label: 'Disetujui (ACC)', color: 'success' },
  REJECTED: { label: 'Ditolak', color: 'error' },
  CANCELLED: { label: 'Dibatalkan', color: 'secondary' }
}

const ParticipantDashboardView = () => {
  const {
    data,
    loading,
    savingProfile,
    error,
    profileSuccess,
    refetch,
    saveBiodata
  } = useParticipantDashboard()

  const [biodataOpen, setBiodataOpen] = useState(false)
  const [search, setSearch] = useState('')

  const filteredTrainings = useMemo<ParticipantTrainingRow[]>(() => {
    const q = search.trim().toLowerCase()
    if (!q) return data.trainings
    return data.trainings.filter(
      item =>
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        (item.batchLabel ?? '').toLowerCase().includes(q)
    )
  }, [data.trainings, search])

  if (loading) {
    return (
      <div className='flex justify-center items-center min-bs-[320px]'>
        <CircularProgress />
      </div>
    )
  }

  const regStatus = data.activeRegistration
    ? statusMeta[data.activeRegistration.status] ?? { label: data.activeRegistration.status, color: 'info' }
    : null

  return (
    <Grid container spacing={6}>
      {profileSuccess && (
        <Grid size={{ xs: 12 }}>
          <Alert severity='success'>{profileSuccess}</Alert>
        </Grid>
      )}

      {error && !biodataOpen && (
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

      {/* Bagian Atas: Sambutan, Kelengkapan Biodata & Ringkasan */}
      <Grid size={{ xs: 12, lg: 8 }}>
        <Card className='h-full'>
          <CardContent className='flex flex-col gap-6'>
            <div className='flex flex-wrap items-start justify-between gap-4'>
              <div>
                <Typography variant='h5' className='mbe-1'>
                  Halo, {data.userName} 👋
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  Pantau pendaftaran pelatihan, jadwal sesi, dan sertifikat kamu di satu tempat.
                </Typography>
              </div>
              <Button
                component={Link}
                href='/participant/catalog'
                variant='contained'
                disabled={!data.profileCompletion.isComplete || Boolean(data.activeRegistration && ['PENDING', 'WAITLISTED'].includes(data.activeRegistration.status))}
                startIcon={<i className='tabler-compass' />}
              >
                Cari Pelatihan
              </Button>
            </div>

            {/* Kartu Kelengkapan Biodata */}
            <div className='p-4 rounded border bg-actionHover flex flex-col gap-3'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div className='flex items-center gap-2'>
                  <Typography className='font-medium'>Kelengkapan Biodata</Typography>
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
                  size='small'
                  variant={data.profileCompletion.isComplete ? 'tonal' : 'contained'}
                  color={data.profileCompletion.isComplete ? 'primary' : 'warning'}
                  onClick={() => setBiodataOpen(true)}
                  startIcon={<i className='tabler-user-edit' />}
                >
                  {data.profileCompletion.isComplete ? 'Ubah Biodata' : 'Lengkapi Biodata'}
                </Button>
              </div>

              <LinearProgress
                variant='determinate'
                value={data.profileCompletion.percentage}
                color={data.profileCompletion.isComplete ? 'success' : 'warning'}
                className='bs-2 rounded'
              />

              <Typography variant='body2' color='text.secondary'>
                {data.profileCompletion.isComplete
                  ? 'Biodata sudah lengkap. Kamu bisa mengajukan pendaftaran pelatihan.'
                  : `Lengkapi data berikut sebelum mendaftar: ${
                    data.profileCompletion.missingFields.length > 0
                      ? data.profileCompletion.missingFields.join(', ')
                      : 'NIK, No. HP, Pendidikan, dan Alamat'
                  }.`}
              </Typography>
            </div>

            <Divider />

            {/* Ringkasan Angka Utama */}
            <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
              <div className='flex items-center gap-3'>
                <CustomAvatar variant='rounded' skin='light' size={48} color='primary'>
                  <i className='tabler-school text-2xl' />
                </CustomAvatar>
                <div>
                  <Typography variant='body2' color='text.secondary'>
                    Pelatihan Aktif
                  </Typography>
                  <Typography variant='h5'>{data.stats.activeTrainingsCount}</Typography>
                </div>
              </div>

              <div className='flex items-center gap-3'>
                <CustomAvatar variant='rounded' skin='light' size={48} color='success'>
                  <i className='tabler-checks text-2xl' />
                </CustomAvatar>
                <div>
                  <Typography variant='body2' color='text.secondary'>
                    Pelatihan Selesai
                  </Typography>
                  <Typography variant='h5'>{data.stats.completedTrainingsCount}</Typography>
                </div>
              </div>

              <div className='flex items-center gap-3'>
                <CustomAvatar variant='rounded' skin='light' size={48} color='info'>
                  <i className='tabler-certificate text-2xl' />
                </CustomAvatar>
                <div>
                  <Typography variant='body2' color='text.secondary'>
                    Sertifikat Terbit
                  </Typography>
                  <Typography variant='h5'>{data.stats.certificatesCount}</Typography>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </Grid>

      {/* Kolom Kanan: Status ACC Admin & Jadwal Terdekat */}
      <Grid size={{ xs: 12, lg: 4 }}>
        <div className='flex flex-col gap-6'>
          {/* Status Pendaftaran (Cek ACC Admin/Pegawai) */}
          <Card>
            <CardHeader
              title='Status Pendaftaran'
              action={
                <Button component={Link} href='/participant/registrations' size='small'>
                  Detail
                </Button>
              }
            />
            <CardContent className='flex flex-col gap-3'>
              {data.activeRegistration && regStatus ? (
                <>
                  <div className='flex items-center justify-between gap-2'>
                    <Typography variant='caption' color='text.secondary'>
                      {data.activeRegistration.registrationCode}
                    </Typography>
                    <Chip size='small' variant='tonal' color={regStatus.color} label={regStatus.label} />
                  </div>
                  <Typography className='font-medium'>{data.activeRegistration.trainingTitle}</Typography>
                  <Typography variant='body2' color='text.secondary'>
                    {data.activeRegistration.status === 'APPROVED'
                      ? 'Pendaftaran sudah di-ACC. Silakan buka workspace kelas untuk mengikuti sesi.'
                      : data.activeRegistration.status === 'REJECTED'
                        ? data.activeRegistration.rejectionReason || 'Pendaftaran belum disetujui admin.'
                        : 'Menunggu pemeriksaan dan ACC dari admin/pegawai.'}
                  </Typography>
                  {data.activeRegistration.status === 'APPROVED' && (
                    <Button
                      component={Link}
                      href={`/participant/trainings/${data.activeRegistration.trainingId}`}
                      variant='contained'
                      size='small'
                    >
                      Masuk ke Kelas
                    </Button>
                  )}
                </>
              ) : (
                <Typography variant='body2' color='text.secondary'>
                  Belum ada pengajuan pendaftaran yang sedang diproses.
                </Typography>
              )}
            </CardContent>
          </Card>

          {/* Jadwal Sesi Terdekat */}
          <Card>
            <CardHeader title='Jadwal Terdekat' />
            <CardContent className='flex flex-col gap-3'>
              {data.upcomingSession ? (
                <>
                  <Typography variant='caption' color='primary.main' className='font-medium'>
                    {data.upcomingSession.trainingTitle}
                  </Typography>
                  <Typography className='font-medium'>
                    Sesi {data.upcomingSession.sessionNumber}: {data.upcomingSession.title}
                  </Typography>
                  <div className='flex flex-col gap-1'>
                    <Typography variant='body2' color='text.secondary'>
                      <i className='tabler-calendar mie-1 align-middle' />
                      {new Date(data.upcomingSession.sessionDate).toLocaleString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      })}
                    </Typography>
                    {data.upcomingSession.location && (
                      <Typography variant='body2' color='text.secondary'>
                        <i className='tabler-map-pin mie-1 align-middle' />
                        {data.upcomingSession.location}
                      </Typography>
                    )}
                  </div>
                  <Button
                    component={Link}
                    href={`/participant/trainings/${data.upcomingSession.trainingId}`}
                    variant='tonal'
                    size='small'
                  >
                    Buka Kelas
                  </Button>
                </>
              ) : (
                <Typography variant='body2' color='text.secondary'>
                  Belum ada jadwal sesi terdekat.
                </Typography>
              )}
            </CardContent>
          </Card>
        </div>
      </Grid>

      {/* Tabel Pelatihan & Sertifikat */}
      <Grid size={{ xs: 12 }}>
        <Card>
          <CardHeader
            title='Pelatihan & Sertifikat Saya'
            action={
              <CustomTextField
                size='small'
                placeholder='Cari pelatihan...'
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            }
            className='flex-wrap gap-4'
          />
          <div className='overflow-x-auto'>
            <table className={tableStyles.table}>
              <thead>
              <tr>
                <th>Pelatihan</th>
                <th>Progres Sesi</th>
                <th>Nilai</th>
                <th>Sertifikat</th>
                <th align='right'>Aksi</th>
              </tr>
              </thead>
              <tbody>
              {filteredTrainings.length === 0 ? (
                <tr>
                  <td colSpan={5} className='text-center'>
                    Belum ada pelatihan yang diikuti.
                  </td>
                </tr>
              ) : (
                filteredTrainings.map(row => {
                  const progress =
                    row.totalSessions > 0
                      ? Math.min(100, Math.round((row.completedSessions / row.totalSessions) * 100))
                      : 0

                  return (
                    <tr key={row.id}>
                      <td>
                        <div className='flex flex-col'>
                          <Typography className='font-medium' color='text.primary'>
                            {row.title}
                          </Typography>
                          <Typography variant='caption' color='text.secondary'>
                            {row.code}
                            {row.batchLabel ? ` • ${row.batchLabel}` : ''}
                          </Typography>
                        </div>
                      </td>
                      <td>
                        <div className='flex items-center gap-3 min-is-44'>
                          <Typography variant='body2' className='font-medium'>
                            {progress}%
                          </Typography>
                          <LinearProgress
                            variant='determinate'
                            value={progress}
                            className='is-full bs-2 rounded'
                          />
                          <Typography variant='caption' color='text.secondary'>
                            {row.completedSessions}/{row.totalSessions}
                          </Typography>
                        </div>
                      </td>
                      <td>
                        <Typography variant='body2'>
                          {row.finalScore !== null ? row.finalScore : '-'}
                        </Typography>
                      </td>
                      <td>
                        <Chip
                          size='small'
                          variant='tonal'
                          color={row.hasCertificate ? 'success' : 'secondary'}
                          label={row.hasCertificate ? 'Tersedia' : 'Belum Terbit'}
                        />
                      </td>
                      <td align='right'>
                        <Button component={Link} href={row.href} size='small' variant='tonal'>
                          Masuk Kelas
                        </Button>
                      </td>
                    </tr>
                  )
                })
              )}
              </tbody>
            </table>
          </div>
        </Card>
      </Grid>

      <CompleteBiodataModal
        open={biodataOpen}
        onClose={() => setBiodataOpen(false)}
        initialData={data.profile}
        saving={savingProfile}
        error={error}
        onSubmit={saveBiodata}
      />
    </Grid>
  )
}

export default ParticipantDashboardView
