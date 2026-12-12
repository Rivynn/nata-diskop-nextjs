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
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import { useParticipantAssessments } from '@/hooks/participant/useParticipantAssessments'
import type { ParticipantAssessmentsPageDTO } from '@/services/participant/participantAssessments.service'
import type { ThemeColor } from '@core/types'

type Props = {
  trainingId: string
  initialData?: ParticipantAssessmentsPageDTO | null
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

const formatScore = (score: number | null) => {
  if (score === null || score === undefined) return '-'

  return Number.isInteger(score) ? String(score) : score.toFixed(2)
}

const getStatusConfig = (
  status: string | undefined,
  isPassed: boolean | undefined
): { label: string; color: ThemeColor; icon: string } => {
  if (isPassed || status === 'PASSED') {
    return { label: 'Lulus Pelatihan', color: 'success', icon: 'tabler-circle-check' }
  }
  if (status === 'REMEDIAL') {
    return { label: 'Perlu Remedial', color: 'warning', icon: 'tabler-refresh-alert' }
  }
  if (status === 'FAILED') {
    return { label: 'Belum Lulus', color: 'error', icon: 'tabler-circle-x' }
  }

  return { label: 'Menunggu Penilaian', color: 'info', icon: 'tabler-hourglass' }
}

const ParticipantLearningAssessmentsView = ({ trainingId, initialData = null }: Props) => {
  const { data, loading, error, refetch } = useParticipantAssessments(trainingId, initialData)

  if (loading && !data) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={150} />
        </Grid>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Skeleton variant='rounded' height={420} />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Skeleton variant='rounded' height={420} />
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
            <i className='tabler-clipboard-off text-3xl' />
          </Avatar>
          <div className='flex flex-col gap-1'>
            <Typography variant='h5'>Nilai & Kelulusan Belum Dapat Dimuat</Typography>
            <Typography variant='body2' color='text.secondary' className='max-w-[460px]'>
              {error || 'Terjadi kendala saat memuat data penilaian.'}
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

  const learningBasePath = `/participant/trainings/${data.training.id}/learning`
  const latest = data.latestAssessment
  const statusCfg = getStatusConfig(latest?.status, latest?.isPassed)

  const scoreComponents = latest
    ? [
      {
        label: 'Kehadiran',
        value: latest.attendanceScore,
        icon: 'tabler-user-check',
        color: 'success' as ThemeColor
      },
      {
        label: 'Tugas & Latihan',
        value: latest.taskScore,
        icon: 'tabler-notebook',
        color: 'primary' as ThemeColor
      },
      {
        label: 'Ujian / Evaluasi',
        value: latest.examScore,
        icon: 'tabler-file-certificate',
        color: 'info' as ThemeColor
      },
      {
        label: 'Praktik / Proyek',
        value: latest.practiceScore,
        icon: 'tabler-tools',
        color: 'warning' as ThemeColor
      }
    ]
    : []

  return (
    <Grid container spacing={6}>
      {/* Banner Header */}
      <Grid size={{ xs: 12 }}>
        <Card className='overflow-hidden border'>
          <Box
            className='p-6'
            sx={{
              background:
                'linear-gradient(120deg, var(--mui-palette-primary-lightOpacity) 0%, var(--mui-palette-success-lightOpacity) 55%, var(--mui-palette-background-paper) 100%)'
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
                    color={statusCfg.color}
                    variant='tonal'
                    icon={<i className={statusCfg.icon} />}
                    label={statusCfg.label}
                  />
                </div>

                <Typography variant='h4' fontWeight={700}>
                  Nilai & Status Kelulusan
                </Typography>

                <Typography variant='body2' color='text.secondary'>
                  {data.training.title} • Batas nilai kelulusan minimal:{' '}
                  <strong>{data.training.passingScore}</strong>
                </Typography>
              </div>

              <div className='flex flex-wrap items-center gap-2'>
                <Button
                  component={Link}
                  href={`${learningBasePath}/tasks`}
                  variant='tonal'
                  color='info'
                  size='small'
                  startIcon={<i className='tabler-checklist' />}
                >
                  Tugas &amp; Projek
                </Button>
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

      {!data.training.assessmentEnabled && (
        <Grid size={{ xs: 12 }}>
          <Alert severity='info'>
            Pelatihan ini tidak mengaktifkan sistem penilaian angka/ujian terstruktur. Kelulusan
            mengacu pada penyelesaian sesi dan ketentuan penyelenggara.
          </Alert>
        </Grid>
      )}

      {/* Kolom Kiri: Ringkasan Nilai Akhir & Komponen Nilai */}
      <Grid size={{ xs: 12, lg: 8 }} className='flex flex-col gap-6'>
        <Card className='border'>
          <CardContent className='flex flex-col gap-5 p-6'>
            <div className='flex flex-wrap items-center justify-between gap-4'>
              <div>
                <Typography variant='h6' fontWeight={700}>
                  Rekapitulasi Penilaian
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  {latest?.evaluatedAt
                    ? `Dinilai pada ${formatDate(latest.evaluatedAt)}${
                      latest.evaluatedByName ? ` oleh ${latest.evaluatedByName}` : ''
                    }`
                    : 'Menunggu hasil evaluasi dari instruktur/admin'}
                </Typography>
              </div>

              <Box className='flex items-center gap-3 rounded-xl border bg-actionHover px-4 py-2.5'>
                <div>
                  <Typography variant='caption' color='text.secondary' className='block'>
                    Nilai Akhir
                  </Typography>
                  <Typography variant='h4' fontWeight={700} color='primary.main'>
                    {formatScore(latest?.finalScore ?? null)}
                  </Typography>
                </div>
                {latest?.gradeLabel && (
                  <Chip size='medium' color='primary' label={`Grade ${latest.gradeLabel}`} />
                )}
                {latest && (
                  <Chip
                    size='small'
                    variant='tonal'
                    color={latest.finalScoreSource === 'MANUAL' ? 'warning' : 'success'}
                    label={
                      latest.finalScoreSource === 'MANUAL'
                        ? 'Nilai Manual Pelatih'
                        : 'Dari Tugas & Sistem'
                    }
                  />
                )}
              </Box>
            </div>

            {latest?.autoTaskScore !== null && latest?.autoTaskScore !== undefined && (
              <Alert severity='info' className='py-1'>
                Nilai Tugas Terbobot dari pengumpulan tugas: <strong>{latest.autoTaskScore}</strong>
                {latest.finalScoreSource === 'MANUAL' && latest.manualOverrideReason
                  ? ` • Catatan Penyesuaian Pelatih: ${latest.manualOverrideReason}`
                  : ''}
              </Alert>
            )}

            {latest ? (
              <>
                <Grid container spacing={3.5}>
                  {scoreComponents.map(item => {
                    const numericVal = item.value ?? 0
                    const clampedPercent = Math.max(0, Math.min(100, numericVal))

                    return (
                      <Grid key={item.label} size={{ xs: 12, sm: 6 }}>
                        <Box className='flex flex-col gap-2.5 rounded-xl border p-4'>
                          <div className='flex items-center justify-between'>
                            <div className='flex items-center gap-2.5'>
                              <Avatar
                                variant='rounded'
                                className='bs-9 is-9'
                                sx={{
                                  bgcolor: `var(--mui-palette-${item.color}-lightOpacity)`,
                                  color: `var(--mui-palette-${item.color}-main)`
                                }}
                              >
                                <i className={`${item.icon} text-lg`} />
                              </Avatar>
                              <Typography variant='subtitle2' fontWeight={700}>
                                {item.label}
                              </Typography>
                            </div>

                            <Typography variant='h6' fontWeight={700}>
                              {formatScore(item.value)}
                            </Typography>
                          </div>

                          <LinearProgress
                            variant='determinate'
                            value={item.value !== null ? clampedPercent : 0}
                            color={item.color}
                            className='bs-2 rounded-full'
                          />
                        </Box>
                      </Grid>
                    )
                  })}
                </Grid>

                {latest.feedback && (
                  <>
                    <Divider />
                    <Box className='rounded-xl bg-actionHover p-4'>
                      <Typography variant='subtitle2' fontWeight={700} className='mb-1'>
                        Catatan & Umpan Balik Instruktur
                      </Typography>
                      <Typography
                        variant='body2'
                        color='text.secondary'
                        className='whitespace-pre-line'
                      >
                        {latest.feedback}
                      </Typography>
                    </Box>
                  </>
                )}
              </>
            ) : (
              <Box className='rounded-xl border border-dashed p-10 text-center'>
                <Typography variant='subtitle1' fontWeight={700}>
                  Nilai Belum Tersedia
                </Typography>
                <Typography variant='body2' color='text.secondary' className='mt-1'>
                  Hasil penilaian akan muncul setelah instruktur atau penyelenggara menginput nilai
                  pelatihan kamu.
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      </Grid>

      {/* Kolom Kanan: Status Kelulusan, Kehadiran & Sertifikat */}
      <Grid size={{ xs: 12, lg: 4 }} className='flex flex-col gap-6'>
        <Card className='border'>
          <CardContent className='flex flex-col gap-4 p-5'>
            <Typography variant='h6' fontWeight={700}>
              Ringkasan Kelulusan
            </Typography>

            <Box
              className='flex items-center gap-3 rounded-xl p-4'
              sx={{
                bgcolor: `var(--mui-palette-${statusCfg.color}-lightOpacity)`,
                color: `var(--mui-palette-${statusCfg.color}-main)`
              }}
            >
              <i className={`${statusCfg.icon} text-2xl shrink-0`} />
              <div>
                <Typography variant='subtitle2' fontWeight={700} color='inherit'>
                  {statusCfg.label}
                </Typography>
                <Typography variant='caption' color='inherit'>
                  Standar kelulusan: minimal nilai {data.training.passingScore}
                </Typography>
              </div>
            </Box>

            <Divider />

            <div className='flex flex-col gap-2.5 text-sm'>
              <div className='flex items-center justify-between'>
                <span className='text-textSecondary'>Kehadiran Sesi</span>
                <span className='font-semibold'>
                  {data.participant.attendedSessions}/{data.participant.totalSessions} (
                  {data.participant.attendanceRatePercent}%)
                </span>
              </div>

              <div className='flex items-center justify-between'>
                <span className='text-textSecondary'>Batas Nilai Lulus</span>
                <span className='font-semibold'>{data.training.passingScore}</span>
              </div>

              <div className='flex items-center justify-between'>
                <span className='text-textSecondary'>Sertifikat</span>
                <span className='font-semibold'>
                  {data.certificate.status === 'ISSUED'
                    ? data.certificate.certificateNumber || 'Terbit'
                    : data.training.certificateEnabled
                      ? 'Belum terbit'
                      : 'Tidak tersedia'}
                </span>
              </div>
            </div>

            {data.training.certificateEnabled && (
              <Button
                component={Link}
                href={`${learningBasePath}/certificate`}
                variant={latest?.isPassed ? 'contained' : 'tonal'}
                color={latest?.isPassed ? 'success' : 'primary'}
                fullWidth
                startIcon={<i className='tabler-certificate' />}
              >
                Lihat Halaman Sertifikat
              </Button>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default ParticipantLearningAssessmentsView
