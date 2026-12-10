'use client'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import { useParticipantCertificate } from '@/hooks/participant/useParticipantCertificate'
import type { ParticipantTrainingCertificateDTO } from '@/services/participant/participantCertificate.service'

type Props = {
  trainingId: string
  initialData?: ParticipantTrainingCertificateDTO | null
}

const formatDate = (value?: string | null) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

const ParticipantLearningCertificateView = ({ trainingId, initialData = null }: Props) => {
  const { data, loading, error, refetch } = useParticipantCertificate(trainingId, initialData)

  if (loading && !data) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={150} />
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
      <Card className='border'>
        <CardContent className='flex flex-col items-center gap-4 py-14 text-center'>
          <Avatar
            variant='rounded'
            className='bs-16 is-16'
            sx={{
              bgcolor: 'var(--mui-palette-error-lightOpacity)',
              color: 'var(--mui-palette-error-main)'
            }}
          >
            <i className='tabler-certificate-off text-3xl' />
          </Avatar>
          <div className='flex flex-col gap-1'>
            <Typography variant='h5' fontWeight={700}>
              Sertifikat Belum Dapat Dimuat
            </Typography>
            <Typography variant='body2' color='text.secondary' className='max-w-[460px]'>
              {error || 'Terjadi kendala saat memuat data sertifikat.'}
            </Typography>
          </div>
          <div className='flex flex-wrap items-center justify-center gap-2.5'>
            <Button
              component={Link}
              href={`/participant/trainings/${trainingId}/learning`}
              variant='tonal'
              color='secondary'
              startIcon={<i className='tabler-arrow-left' />}
            >
              Kembali ke Ruang Belajar
            </Button>
            <Button
              variant='contained'
              startIcon={<i className='tabler-refresh' />}
              onClick={() => void refetch()}
            >
              Muat Ulang
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const learningBasePath = `/participant/trainings/${data.training.id}/learning`
  const cert = data.certificate
  const isIssued = cert?.status === 'ISSUED'
  const isRevoked = cert?.status === 'REVOKED'

  return (
    <Grid container spacing={6}>
      {/* Hero Banner */}
      <Grid size={{ xs: 12 }}>
        <Card className='overflow-hidden border'>
          <Box
            className='p-6'
            sx={{
              background:
                'linear-gradient(120deg, var(--mui-palette-success-lightOpacity) 0%, var(--mui-palette-primary-lightOpacity) 55%, var(--mui-palette-background-paper) 100%)'
            }}
          >
            <div className='flex flex-wrap items-start justify-between gap-4'>
              <div className='flex flex-col gap-2'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Chip size='small' color='primary' label={data.training.code} />
                  {data.training.batchLabel && (
                    <Chip
                      size='small'
                      variant='tonal'
                      color='secondary'
                      label={data.training.batchLabel}
                    />
                  )}
                  <Chip
                    size='small'
                    color={isIssued ? 'success' : isRevoked ? 'error' : 'warning'}
                    variant='tonal'
                    icon={
                      <i
                        className={
                          isIssued
                            ? 'tabler-circle-check'
                            : isRevoked
                              ? 'tabler-ban'
                              : 'tabler-hourglass'
                        }
                      />
                    }
                    label={
                      isIssued
                        ? 'Sertifikat Terbit'
                        : isRevoked
                          ? 'Sertifikat Dicabut'
                          : 'Belum Terbit'
                    }
                  />
                </div>

                <Typography variant='h4' fontWeight={700}>
                  Sertifikat Pelatihan
                </Typography>

                <Typography variant='body2' color='text.secondary'>
                  {data.training.title} • Lihat detail sertifikat dan buka halaman cetak resmi.
                </Typography>
              </div>

              <div className='flex flex-wrap items-center gap-2'>
                <Button
                  component={Link}
                  href={learningBasePath}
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

      {/* Kolom Kiri: Kartu Sertifikat */}
      <Grid size={{ xs: 12, lg: 8 }} className='flex flex-col gap-6'>
        <Card className='border'>
          <CardContent className='flex flex-col gap-5 p-6'>
            {!data.training.certificateEnabled ? (
              <Alert severity='info'>
                Pelatihan ini tidak menyediakan penerbitan sertifikat.
              </Alert>
            ) : !cert ? (
              <Box className='flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center'>
                <Avatar
                  variant='rounded'
                  className='bs-14 is-14'
                  sx={{
                    bgcolor: 'var(--mui-palette-warning-lightOpacity)',
                    color: 'var(--mui-palette-warning-main)'
                  }}
                >
                  <i className='tabler-award text-3xl' />
                </Avatar>
                <Typography variant='h6' fontWeight={700}>
                  Sertifikat Belum Diterbitkan
                </Typography>
                <Typography variant='body2' color='text.secondary' className='max-w-[460px]'>
                  Sertifikat akan tampil setelah diterbitkan oleh penyelenggara untuk pelatihan ini.
                </Typography>
                <Button
                  component={Link}
                  href={`${learningBasePath}/assessments`}
                  variant='tonal'
                  color='primary'
                  startIcon={<i className='tabler-file-certificate' />}
                >
                  Cek Nilai & Kelulusan
                </Button>
              </Box>
            ) : (
              <>
                <Box
                  className='flex flex-col gap-4 rounded-2xl border-2 p-6'
                  sx={{
                    borderColor: isIssued
                      ? 'var(--mui-palette-success-main)'
                      : 'var(--mui-palette-error-main)',
                    bgcolor: 'var(--mui-palette-action-hover)'
                  }}
                >
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <Typography
                      variant='overline'
                      fontWeight={700}
                      color={isIssued ? 'success.main' : 'error.main'}
                    >
                      SERTIFIKAT PENYELESAIAN PELATIHAN
                    </Typography>
                    <Chip
                      size='small'
                      color={isIssued ? 'success' : 'error'}
                      label={cert.certificateNumber}
                    />
                  </div>

                  <div>
                    <Typography variant='caption' color='text.secondary'>
                      Diberikan kepada peserta:
                    </Typography>
                    <Typography variant='h5' fontWeight={700}>
                      {data.participant.fullName}
                    </Typography>
                  </div>

                  <div>
                    <Typography variant='caption' color='text.secondary'>
                      Untuk program pelatihan:
                    </Typography>
                    <Typography variant='h6' fontWeight={700} color='primary.main'>
                      {cert.trainingTitle}
                    </Typography>
                  </div>

                  <Divider />

                  <Grid container spacing={3}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant='caption' color='text.secondary' className='block'>
                        Nomor Sertifikat
                      </Typography>
                      <Typography variant='body2' fontWeight={700}>
                        {cert.certificateNumber}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant='caption' color='text.secondary' className='block'>
                        Tanggal Terbit
                      </Typography>
                      <Typography variant='body2' fontWeight={700}>
                        {formatDate(cert.issuedAt)}
                      </Typography>
                    </Grid>
                  </Grid>
                </Box>

                {isRevoked && (
                  <Alert severity='error'>
                    Sertifikat ini telah dicabut
                    {cert.revokedReason ? `: ${cert.revokedReason}` : '.'}
                  </Alert>
                )}

                {isIssued && (
                  <div className='flex flex-wrap items-center justify-between gap-3'>
                    <Typography variant='caption' color='text.secondary'>
                      URL Cetak: <strong>{cert.printUrl}</strong>
                    </Typography>

                    <Button
                      component='a'
                      href={cert.printUrl}
                      target='_blank'
                      rel='noopener noreferrer'
                      variant='contained'
                      color='success'
                      startIcon={<i className='tabler-printer' />}
                    >
                      Buka & Cetak Sertifikat
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </Grid>

      {/* Kolom Kanan: Ringkasan Kualifikasi */}
      <Grid size={{ xs: 12, lg: 4 }} className='flex flex-col gap-6'>
        <Card className='border'>
          <CardContent className='flex flex-col gap-3.5 p-5'>
            <Typography variant='h6' fontWeight={700}>
              Ringkasan Kualifikasi
            </Typography>

            <div className='flex items-center justify-between text-sm'>
              <span className='text-textSecondary'>Kehadiran Sesi</span>
              <span className='font-semibold'>
                {data.participant.attendedSessions}/{data.participant.totalSessions} (
                {data.participant.attendanceRatePercent}%)
              </span>
            </div>

            <div className='flex items-center justify-between text-sm'>
              <span className='text-textSecondary'>Nilai Akhir</span>
              <span className='font-semibold'>
                {data.assessment?.finalScore !== null &&
                data.assessment?.finalScore !== undefined
                  ? data.assessment.finalScore
                  : '-'}
              </span>
            </div>

            <div className='flex items-center justify-between text-sm'>
              <span className='text-textSecondary'>Status Kelulusan</span>
              <span className='font-semibold'>
                {data.assessment?.isPassed ? 'Lulus' : data.assessment?.status || 'Menunggu'}
              </span>
            </div>

            {data.training.certificateNote && (
              <>
                <Divider />
                <Typography variant='caption' color='text.secondary'>
                  {data.training.certificateNote}
                </Typography>
              </>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default ParticipantLearningCertificateView
