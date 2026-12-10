'use client'

import { useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Collapse from '@mui/material/Collapse'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import { useParticipantAttendance } from '@/hooks/participant/useParticipantAttendance'
import type { ParticipantAttendancePageDTO } from '@/services/participant/participantAttendance.service'

type Props = {
  trainingId: string
  initialData?: ParticipantAttendancePageDTO | null
}

const formatClockTime = (value?: string | null) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

const formatDateShort = (value?: string | null) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

const getInitials = (name?: string | null) => {
  if (!name?.trim()) return '?'

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase()
}

const ParticipantLearningAttendanceView = ({ trainingId, initialData = null }: Props) => {
  const { data, loading, submitting, error, submitMessage, submitByCode, refetch } =
    useParticipantAttendance(trainingId, initialData)

  const [codeInput, setCodeInput] = useState<string>('')
  const [showAttendedList, setShowAttendedList] = useState<boolean>(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!codeInput.trim()) return
    const ok = await submitByCode(codeInput)
    if (ok) {
      setCodeInput('')
    }
  }

  if (loading && !data) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={140} />
        </Grid>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Skeleton variant='rounded' height={380} />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Skeleton variant='rounded' height={380} />
        </Grid>
      </Grid>
    )
  }

  if (error || !data) {
    return (
      <Card>
        <CardContent className='flex flex-col items-center gap-4 py-14 text-center'>
          <Avatar
            variant='rounded'
            className='bs-16 is-16'
            sx={{
              bgcolor: 'var(--mui-palette-error-lightOpacity)',
              color: 'var(--mui-palette-error-main)'
            }}
          >
            <i className='tabler-alert-circle text-3xl' />
          </Avatar>
          <div className='flex flex-col gap-1'>
            <Typography variant='h5'>Halaman Absensi Tidak Dapat Dimuat</Typography>
            <Typography variant='body2' color='text.secondary' className='max-w-[460px]'>
              {error || 'Terjadi kendala saat memuat data absensi.'}
            </Typography>
          </div>
          <div className='flex flex-wrap items-center justify-center gap-2.5'>
            <Button
              component={Link}
              href={`/participant/trainings/${trainingId}/learning`}
              variant='tonal'
              color='secondary'
            >
              Kembali ke Ruang Belajar
            </Button>
            <Button variant='contained' onClick={() => void refetch()}>
              Muat Ulang
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const attendanceBaseUrl = `/participant/trainings/${data.training.id}/learning/attendance`
  const qrUrl = `${attendanceBaseUrl}/qr`
  const faceUrl = `${attendanceBaseUrl}/face`

  const activeSession = data.activeSession
  const hasOpenSession = Boolean(activeSession && activeSession.isAttendanceWindowOpen)
  const alreadyCheckedIn = Boolean(
    data.myAttendance &&
    (data.myAttendance.status === 'PRESENT' || data.myAttendance.status === 'LATE')
  )

  return (
    <Grid container spacing={6}>
      {/* Header Banner */}
      <Grid size={{ xs: 12 }}>
        <Card className='overflow-hidden border'>
          <Box
            className='p-6'
            sx={{
              background:
                'linear-gradient(120deg, var(--mui-palette-success-lightOpacity) 0%, var(--mui-palette-info-lightOpacity) 55%, var(--mui-palette-background-paper) 100%)'
            }}
          >
            <div className='flex flex-wrap items-start justify-between gap-4'>
              <div className='flex flex-col gap-2'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Chip size='small' color='primary' label={data.training.code} />
                  {data.training.batchLabel && (
                    <Chip size='small' variant='tonal' color='secondary' label={data.training.batchLabel} />
                  )}
                  <Chip
                    size='small'
                    color={hasOpenSession ? 'success' : 'secondary'}
                    variant={hasOpenSession ? 'filled' : 'tonal'}
                    icon={
                      <i className={hasOpenSession ? 'tabler-broadcast' : 'tabler-clock-pause'} />
                    }
                    label={hasOpenSession ? 'Sesi Absensi Aktif' : 'Tidak Ada Sesi Aktif'}
                  />
                </div>

                <Typography variant='h4' fontWeight={700}>
                  Presensi & Kehadiran Kelas
                </Typography>

                <Typography variant='body2' color='text.secondary'>
                  {data.training.title} • Absensi hanya dapat dilakukan saat sesi dibuka oleh
                  pelatih.
                </Typography>
              </div>

              <div className='flex flex-wrap items-center gap-2'>
                <Button
                  component={Link}
                  href={`/participant/trainings/${data.training.id}/learning`}
                  variant='tonal'
                  color='secondary'
                  size='small'
                  startIcon={<i className='tabler-arrow-left' />}
                >
                  Ruang Belajar
                </Button>
                <Button
                  size='small'
                  variant='tonal'
                  color='primary'
                  startIcon={<i className='tabler-refresh' />}
                  disabled={loading}
                  onClick={() => void refetch()}
                >
                  Segarkan
                </Button>
              </div>
            </div>
          </Box>
        </Card>
      </Grid>

      {/* Kolom Kiri: Area Absensi (Aktif vs Tidak Aktif) + Daftar Peserta Hadir */}
      <Grid size={{ xs: 12, lg: 8 }} className='flex flex-col gap-6'>
        {!hasOpenSession ? (
          <Card className='border'>
            <CardContent className='flex flex-col items-center gap-4 py-12 text-center'>
              <Avatar
                variant='rounded'
                className='bs-16 is-16'
                sx={{
                  bgcolor: 'var(--mui-palette-warning-lightOpacity)',
                  color: 'var(--mui-palette-warning-main)'
                }}
              >
                <i className='tabler-calendar-off text-3xl' />
              </Avatar>
              <div className='flex max-w-[480px] flex-col gap-1.5'>
                <Typography variant='h5' fontWeight={700}>
                  Tidak Ada Sesi Absensi yang Sedang Dibuka
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  Saat ini belum ada sesi yang dibuka absensinya oleh pelatih. Silakan tunggu hingga
                  sesi dimulai dan absensi diaktifkan, lalu tekan tombol Segarkan.
                </Typography>
              </div>
              <div className='flex flex-wrap items-center justify-center gap-2.5 pt-1'>
                <Button
                  variant='contained'
                  startIcon={<i className='tabler-refresh' />}
                  onClick={() => void refetch()}
                >
                  Cek Status Sesi
                </Button>
                <Button
                  component={Link}
                  href={`/participant/trainings/${data.training.id}/learning/schedule`}
                  variant='tonal'
                  color='secondary'
                  startIcon={<i className='tabler-calendar-time' />}
                >
                  Lihat Jadwal Sesi
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className='border'>
            <CardContent className='flex flex-col gap-5 p-6'>
              {/* Info Sesi Aktif */}
              <div className='flex flex-wrap items-start justify-between gap-3'>
                <div>
                  <Typography variant='caption' fontWeight={700} color='success.main'>
                    SESI {activeSession?.sessionNumber} • ABSENSI TERBUKA
                  </Typography>
                  <Typography variant='h5' fontWeight={700}>
                    {activeSession?.title}
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    {formatDateShort(activeSession?.sessionDate)}
                    {activeSession?.location ? ` • ${activeSession.location}` : ''}
                    {activeSession?.attendanceOpenedAt
                      ? ` • Dibuka pukul ${formatClockTime(activeSession.attendanceOpenedAt)}`
                      : ''}
                  </Typography>
                </div>

                {alreadyCheckedIn && (
                  <Chip
                    color='success'
                    variant='tonal'
                    icon={<i className='tabler-circle-check' />}
                    label={`Hadir • ${formatClockTime(data.myAttendance?.checkInAt)}`}
                  />
                )}
              </div>

              {submitMessage && (
                <Alert severity={submitMessage.type}>{submitMessage.text}</Alert>
              )}

              {alreadyCheckedIn ? (
                <Alert severity='success' icon={<i className='tabler-circle-check' />}>
                  Kehadiran kamu pada sesi ini sudah tercatat pada pukul{' '}
                  <strong>{formatClockTime(data.myAttendance?.checkInAt)}</strong>.
                </Alert>
              ) : (
                <>
                  {/* 1. Absensi Manual Pakai Kode */}
                  <Box component='form' onSubmit={handleSubmit} className='flex flex-col gap-3 rounded-xl border p-4'>
                    <div className='flex items-center gap-2'>
                      <i className='tabler-key text-lg text-primary' />
                      <Typography variant='subtitle1' fontWeight={700}>
                        Absensi Manual dengan Kode
                      </Typography>
                    </div>
                    <Typography variant='body2' color='text.secondary'>
                      Masukkan kode absensi yang diberikan oleh pelatih untuk sesi ini.
                    </Typography>

                    <div className='flex flex-col gap-3 sm:flex-row sm:items-end'>
                      <CustomTextField
                        fullWidth
                        label='Kode Absensi'
                        placeholder='Contoh: ABS-SESI1-8492'
                        value={codeInput}
                        onChange={e => setCodeInput(e.target.value.toUpperCase())}
                        disabled={submitting}
                      />
                      <Button
                        type='submit'
                        variant='contained'
                        color='success'
                        disabled={submitting || !codeInput.trim()}
                        startIcon={<i className='tabler-check' />}
                        className='shrink-0'
                      >
                        {submitting ? 'Memproses...' : 'Kirim Absensi'}
                      </Button>
                    </div>
                  </Box>

                  {/* 2. Link Terpisah: Scan QR Code & Face Recognition */}
                  <div className='flex flex-col gap-2.5'>
                    <Typography variant='subtitle2' fontWeight={700}>
                      Metode Absensi Lainnya (Halaman Terpisah)
                    </Typography>

                    <Grid container spacing={3}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Box className='flex h-full flex-col justify-between gap-3 rounded-xl border p-4'>
                          <div className='flex items-start gap-3'>
                            <Avatar
                              variant='rounded'
                              sx={{
                                bgcolor: 'var(--mui-palette-info-lightOpacity)',
                                color: 'var(--mui-palette-info-main)'
                              }}
                            >
                              <i className='tabler-qrcode text-xl' />
                            </Avatar>
                            <div>
                              <Typography variant='subtitle2' fontWeight={700}>
                                Scan QR Code
                              </Typography>
                              <Typography variant='caption' color='text.secondary'>
                                Scan otomatis QR sesi yang ditampilkan pelatih.
                              </Typography>
                            </div>
                          </div>

                          <Button
                            component={Link}
                            href={qrUrl}
                            variant='tonal'
                            color='info'
                            size='small'
                            fullWidth
                            endIcon={<i className='tabler-external-link' />}
                          >
                            Buka Scan QR Code
                          </Button>
                        </Box>
                      </Grid>

                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Box className='flex h-full flex-col justify-between gap-3 rounded-xl border p-4'>
                          <div className='flex items-start gap-3'>
                            <Avatar
                              variant='rounded'
                              sx={{
                                bgcolor: 'var(--mui-palette-primary-lightOpacity)',
                                color: 'var(--mui-palette-primary-main)'
                              }}
                            >
                              <i className='tabler-face-id text-xl' />
                            </Avatar>
                            <div className='min-w-0 flex-1'>
                              <div className='flex flex-wrap items-center gap-1.5'>
                                <Typography variant='subtitle2' fontWeight={700}>
                                  Face Recognition
                                </Typography>
                                <Chip
                                  size='small'
                                  variant='tonal'
                                  color={data.faceBiometricRegistered ? 'success' : 'secondary'}
                                  label={
                                    data.faceBiometricRegistered
                                      ? 'Face ID Siap'
                                      : 'Opsional'
                                  }
                                />
                              </div>
                              <Typography variant='caption' color='text.secondary'>
                                {data.faceBiometricRegistered
                                  ? 'Verifikasi kehadiran otomatis menggunakan kamera wajah.'
                                  : 'Belum daftar wajah — daftar di profil pojok kanan atas jika ingin mencoba.'}
                              </Typography>
                            </div>
                          </div>

                          <Button
                            component={Link}
                            href={faceUrl}
                            variant='tonal'
                            color='primary'
                            size='small'
                            fullWidth
                            endIcon={<i className='tabler-external-link' />}
                          >
                            Buka Absensi Wajah
                          </Button>
                        </Box>
                      </Grid>
                    </Grid>
                  </div>
                </>
              )}

              <Divider />

              {/* Pilihan Tampilkan Data Peserta yang Sudah Melakukan Absensi */}
              <div className='flex flex-col gap-3'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='flex items-center gap-2'>
                    <Typography variant='subtitle1' fontWeight={700}>
                      Peserta Sudah Absen
                    </Typography>
                    <Chip
                      size='small'
                      variant='tonal'
                      color='success'
                      label={`${data.attendedParticipants.length} Peserta`}
                    />
                  </div>

                  <Button
                    size='small'
                    variant={showAttendedList ? 'contained' : 'tonal'}
                    color='secondary'
                    startIcon={
                      <i className={showAttendedList ? 'tabler-eye-off' : 'tabler-eye'} />
                    }
                    onClick={() => setShowAttendedList(prev => !prev)}
                  >
                    {showAttendedList
                      ? 'Sembunyikan Daftar Peserta'
                      : 'Tampilkan Peserta Sudah Absen'}
                  </Button>
                </div>

                <Collapse in={showAttendedList}>
                  {data.attendedParticipants.length > 0 ? (
                    <div className='flex flex-col gap-2 pt-1'>
                      {data.attendedParticipants.map((item, idx) => (
                        <Box
                          key={item.id}
                          className='flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3'
                        >
                          <div className='flex items-center gap-3'>
                            <Typography
                              variant='caption'
                              fontWeight={700}
                              color='text.secondary'
                              className='min-is-5'
                            >
                              {idx + 1}.
                            </Typography>
                            <Avatar
                              src={item.avatarUrl || undefined}
                              alt={item.fullName}
                              className='bs-8 is-8 text-xs'
                            >
                              {getInitials(item.fullName)}
                            </Avatar>
                            <div>
                              <Typography variant='body2' fontWeight={600}>
                                {item.fullName}
                              </Typography>
                              <Typography variant='caption' color='text.secondary'>
                                Status: {item.status}
                                {item.method ? ` • ${item.method}` : ''}
                              </Typography>
                            </div>
                          </div>

                          <Chip
                            size='small'
                            color='success'
                            variant='tonal'
                            icon={<i className='tabler-clock' />}
                            label={`Jam ${formatClockTime(item.checkInAt)}`}
                          />
                        </Box>
                      ))}
                    </div>
                  ) : (
                    <Alert severity='info' className='mt-1'>
                      Belum ada peserta yang tercatat absen pada sesi ini.
                    </Alert>
                  )}
                </Collapse>
              </div>
            </CardContent>
          </Card>
        )}
      </Grid>

      {/* Kolom Kanan: Progres Kehadiran & Rekap Sesi */}
      <Grid size={{ xs: 12, lg: 4 }} className='flex flex-col gap-6'>
        <Card className='border'>
          <CardContent className='flex flex-col gap-3 p-5'>
            <Typography variant='h6' fontWeight={700}>
              Progres Kehadiran Saya
            </Typography>
            <div className='flex items-center justify-between text-sm'>
              <span className='text-textSecondary'>
                {data.participant.attendedSessions} / {data.participant.totalSessions} Sesi
              </span>
              <span className='font-bold text-primary'>{data.participant.progressPercent}%</span>
            </div>
            <LinearProgress
              variant='determinate'
              value={data.participant.progressPercent}
              color={data.participant.progressPercent >= 100 ? 'success' : 'primary'}
              className='bs-2 rounded'
            />
          </CardContent>
        </Card>

        <Card className='border'>
          <CardContent className='flex flex-col gap-3 p-5'>
            <Typography variant='h6' fontWeight={700}>
              Riwayat Presensi Sesi
            </Typography>
            <div className='flex flex-col gap-2'>
              {data.recentSessions.map(s => {
                const isAtt = s.myStatus === 'PRESENT' || s.myStatus === 'LATE'

                return (
                  <Box
                    key={s.id}
                    className='flex items-center justify-between gap-2 rounded-lg border p-3'
                  >
                    <div className='min-w-0 flex-1'>
                      <Typography variant='body2' fontWeight={600} className='truncate'>
                        Sesi {s.sessionNumber}: {s.title}
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        {formatDateShort(s.sessionDate)}
                        {s.checkInAt ? ` • Pukul ${formatClockTime(s.checkInAt)}` : ''}
                      </Typography>
                    </div>
                    <Chip
                      size='small'
                      color={isAtt ? 'success' : 'secondary'}
                      variant='tonal'
                      label={isAtt ? s.myStatus : 'Belum Absen'}
                    />
                  </Box>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default ParticipantLearningAttendanceView
