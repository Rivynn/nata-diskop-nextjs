'use client'

// React & Next Imports
import Link from 'next/link'

// MUI Imports
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

// Core & Hook Imports
import CustomAvatar from '@core/components/mui/Avatar'
import type { ThemeColor } from '@core/types'
import { useTrainerTrainingOverview } from '@/hooks/trainer/useTrainerTrainingOverview'
import { getInitials } from '@/utils/getInitials'

type Props = {
  trainingId: string
}

const trainingStatusConfig: Record<
  'DRAFT' | 'OPEN' | 'ONGOING' | 'COMPLETED' | 'CANCELLED',
  {
    label: string
    color: ThemeColor
    icon: string
    alertSeverity: 'info' | 'success' | 'warning' | 'error'
    headline: string
    description: string
    primaryActionLabel: string
    primaryActionHref: (id: string) => string
    primaryActionIcon: string
  }
> = {
  OPEN: {
    label: 'Pendaftaran Dibuka',
    color: 'success',
    icon: 'tabler-door-enter',
    alertSeverity: 'info',
    headline: 'Kelas dalam Tahap Persiapan & Pendaftaran Peserta',
    description:
      'Pelatihan belum dimulai. Anda dapat meninjau susunan jadwal, materi tiap sesi, serta daftar peserta yang sudah masuk.',
    primaryActionLabel: 'Lihat Jadwal & Materi',
    primaryActionHref: id => `/trainer/trainings/${id}/schedule`,
    primaryActionIcon: 'tabler-calendar-time'
  },
  ONGOING: {
    label: 'Sedang Berlangsung',
    color: 'info',
    icon: 'tabler-player-play',
    alertSeverity: 'success',
    headline: 'Pelatihan Sedang Berjalan',
    description:
      'Buka sesi pertemuan untuk memulai absensi langsung, memantau peserta yang hadir, atau memperbarui status kehadiran peserta.',
    primaryActionLabel: 'Buka Sesi & Absensi Langsung',
    primaryActionHref: id => `/trainer/trainings/${id}/sessions`,
    primaryActionIcon: 'tabler-user-check'
  },
  COMPLETED: {
    label: 'Pelatihan Selesai',
    color: 'primary',
    icon: 'tabler-circle-check',
    alertSeverity: 'info',
    headline: 'Seluruh Rangkaian Pelatihan Telah Selesai',
    description:
      'Kelas telah berakhir. Anda dapat meninjau rekap kelulusan, penilaian akhir peserta, sertifikat yang terbit, serta evaluasi kelas.',
    primaryActionLabel: 'Lihat Evaluasi Kelas',
    primaryActionHref: id => `/trainer/trainings/${id}/evaluations`,
    primaryActionIcon: 'tabler-star'
  },
  DRAFT: {
    label: 'Draft / Belum Dibuka',
    color: 'secondary',
    icon: 'tabler-file-pencil',
    alertSeverity: 'warning',
    headline: 'Kelas Masih Berstatus Draft',
    description:
      'Pelatihan ini belum dibuka untuk umum. Anda tetap dapat memeriksa rancangan jadwal dan materi yang disiapkan.',
    primaryActionLabel: 'Periksa Jadwal & Materi',
    primaryActionHref: id => `/trainer/trainings/${id}/schedule`,
    primaryActionIcon: 'tabler-calendar-time'
  },
  CANCELLED: {
    label: 'Dibatalkan',
    color: 'error',
    icon: 'tabler-ban',
    alertSeverity: 'error',
    headline: 'Pelatihan Dibatalkan',
    description:
      'Pelaksanaan kelas ini telah dibatalkan. Data riwayat sesi dan peserta tersimpan sebagai arsip.',
    primaryActionLabel: 'Lihat Peserta Terdaftar',
    primaryActionHref: id => `/trainer/trainings/${id}/participants`,
    primaryActionIcon: 'tabler-users'
  }
}

const sessionStatusMap: Record<
  'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED',
  { label: string; color: ThemeColor }
> = {
  SCHEDULED: { label: 'Terjadwal', color: 'primary' },
  ONGOING: { label: 'Berlangsung', color: 'success' },
  COMPLETED: { label: 'Selesai', color: 'secondary' },
  CANCELLED: { label: 'Dibatalkan', color: 'error' }
}

const methodLabelMap: Record<'OFFLINE' | 'ONLINE' | 'HYBRID', string> = {
  OFFLINE: 'Tatap Muka (Offline)',
  ONLINE: 'Daring (Online)',
  HYBRID: 'Hybrid'
}

const levelLabelMap: Record<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED', string> = {
  BEGINNER: 'Tingkat Dasar',
  INTERMEDIATE: 'Tingkat Menengah',
  ADVANCED: 'Tingkat Lanjutan'
}

const formatDate = (iso?: string | null) => {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d)
}

const formatDateTime = (iso?: string | null) => {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(d)
}

const TrainingOverviewView = ({ trainingId }: Props) => {
  const { data, loading, error, refetch } = useTrainerTrainingOverview(trainingId)

  if (loading) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={170} />
        </Grid>
        {[1, 2, 3, 4].map(item => (
          <Grid key={item} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Skeleton variant='rounded' height={115} />
          </Grid>
        ))}
        <Grid size={{ xs: 12, md: 7 }}>
          <Skeleton variant='rounded' height={320} />
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Skeleton variant='rounded' height={320} />
        </Grid>
      </Grid>
    )
  }

  if (error || !data) {
    return (
      <Alert
        severity='error'
        action={
          <Button color='inherit' size='small' onClick={refetch}>
            Muat Ulang
          </Button>
        }
      >
        {error || 'Data kelas pelatihan tidak ditemukan.'}
      </Alert>
    )
  }

  const { training, myAssignment, instructors, metrics, highlightedSession, recentSessions } = data
  const statusCfg = trainingStatusConfig[training.status]
  const isHead = myAssignment.role === 'HEAD' || myAssignment.isLead

  const sessionProgressPercent =
    metrics.totalSessions > 0
      ? Math.round((metrics.completedSessions / metrics.totalSessions) * 100)
      : 0

  const participantQuotaPercent =
    metrics.quota > 0
      ? Math.min(100, Math.round((metrics.totalParticipants / metrics.quota) * 100))
      : 0

  const passRatePercent =
    metrics.assessedCount > 0
      ? Math.round((metrics.passedCount / metrics.assessedCount) * 100)
      : 0

  // KPI Dinamis berdasarkan Status Kelas
  const kpiCards: Array<{
    title: string
    value: string
    subtitle: string
    icon: string
    color: ThemeColor
  }> =
    training.status === 'COMPLETED'
      ? [
        {
          title: 'Tingkat Kelulusan',
          value: `${passRatePercent}%`,
          subtitle: `${metrics.passedCount} dari ${metrics.assessedCount} peserta lulus`,
          icon: 'tabler-award',
          color: 'success'
        },
        {
          title: 'Rata-rata Nilai Akhir',
          value: metrics.averageScore !== null ? String(metrics.averageScore) : '—',
          subtitle: `Standar kelulusan: ${training.passingScore}`,
          icon: 'tabler-chart-bar',
          color: 'primary'
        },
        {
          title: 'Sertifikat Terbit',
          value: `${metrics.issuedCertificatesCount}`,
          subtitle: `Dari ${metrics.totalParticipants} peserta kelas`,
          icon: 'tabler-certificate',
          color: 'info'
        },
        {
          title: 'Evaluasi Pelatih',
          value: metrics.averageRating !== null ? `${metrics.averageRating} ★` : '—',
          subtitle: `${metrics.totalRatings} ulasan diterima`,
          icon: 'tabler-star',
          color: 'warning'
        }
      ]
      : training.status === 'ONGOING'
        ? [
          {
            title: 'Peserta Mengikuti',
            value: `${metrics.totalParticipants} / ${metrics.quota}`,
            subtitle: `Keterisian kelas ${participantQuotaPercent}%`,
            icon: 'tabler-users',
            color: 'primary'
          },
          {
            title: 'Progres Sesi',
            value: `${metrics.completedSessions} / ${metrics.totalSessions}`,
            subtitle: `${sessionProgressPercent}% pertemuan selesai`,
            icon: 'tabler-calendar-check',
            color: 'success'
          },
          {
            title: 'Sesi Aktif / Terjadwal',
            value: `${metrics.ongoingSessions + metrics.scheduledSessions}`,
            subtitle:
              metrics.ongoingSessions > 0
                ? `${metrics.ongoingSessions} sesi sedang dibuka`
                : `${metrics.scheduledSessions} sesi menunggu dimulai`,
            icon: 'tabler-user-check',
            color: 'info'
          },
          {
            title: 'Total Durasi Materi',
            value: `${Math.round((metrics.totalDurationMinutes / 60) * 10) / 10} Jam`,
            subtitle: `${metrics.totalDurationMinutes} menit pembelajaran`,
            icon: 'tabler-clock',
            color: 'warning'
          }
        ]
        : [
          {
            title: 'Peserta Terdaftar',
            value: `${metrics.totalParticipants} / ${metrics.quota}`,
            subtitle: `Minimal peserta: ${training.minParticipants} orang`,
            icon: 'tabler-users',
            color: 'primary'
          },
          {
            title: 'Rencana Pertemuan',
            value: `${metrics.totalSessions} Sesi`,
            subtitle: `${Math.round((metrics.totalDurationMinutes / 60) * 10) / 10} jam total materi`,
            icon: 'tabler-calendar-time',
            color: 'info'
          },
          {
            title: 'Periode Pelatihan',
            value: formatDate(training.startDate),
            subtitle: `s.d. ${formatDate(training.endDate)}`,
            icon: 'tabler-calendar-event',
            color: 'success'
          },
          {
            title: 'Batas Pendaftaran',
            value: formatDate(training.registrationEnd),
            subtitle: `Mulai ${formatDate(training.registrationStart)}`,
            icon: 'tabler-door-enter',
            color: 'warning'
          }
        ]

  return (
    <Grid container spacing={6}>
      {/* 1. Header Kelas & Banner Status */}
      <Grid size={{ xs: 12 }}>
        <Card sx={{ borderRadius: 2.5 }}>
          <CardContent className='p-6'>
            <div className='flex flex-col lg:flex-row lg:items-start justify-between gap-4'>
              <div className='flex flex-col gap-2 min-w-0'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Chip
                    size='small'
                    variant='tonal'
                    color={statusCfg.color}
                    icon={<i className={statusCfg.icon} />}
                    label={statusCfg.label}
                  />
                  <Chip size='small' variant='outlined' label={training.code} />
                  {training.batchLabel && (
                    <Chip size='small' variant='tonal' color='secondary' label={training.batchLabel} />
                  )}
                  <Chip
                    size='small'
                    variant='tonal'
                    color={isHead ? 'primary' : 'info'}
                    icon={<i className={isHead ? 'tabler-crown' : 'tabler-user-check'} />}
                    label={isHead ? 'Peran Anda: Pelatih Utama' : 'Peran Anda: Pelatih Pembantu'}
                  />
                </div>

                <Typography variant='h4' fontWeight={700} className='mt-1'>
                  {training.title}
                </Typography>

                <Typography variant='body2' color='text.secondary'>
                  {training.shortDescription}
                </Typography>

                <div className='flex flex-wrap items-center gap-4 mt-1 text-textSecondary'>
                  <span className='flex items-center gap-1.5 text-sm'>
                    <i className='tabler-category text-base' />
                    {training.categoryName || 'Umum'}
                  </span>
                  <span className='flex items-center gap-1.5 text-sm'>
                    <i className='tabler-device-laptop text-base' />
                    {methodLabelMap[training.method]}
                  </span>
                  <span className='flex items-center gap-1.5 text-sm'>
                    <i className='tabler-stairs-up text-base' />
                    {levelLabelMap[training.level]}
                  </span>
                  {training.vendorName && (
                    <span className='flex items-center gap-1.5 text-sm'>
                      <i className='tabler-building text-base' />
                      Mitra: {training.vendorName}
                    </span>
                  )}
                </div>
              </div>

              <div className='flex flex-wrap items-center gap-3 shrink-0'>
                <Button
                  component={Link}
                  href={`/trainer/trainings/${training.id}/participants`}
                  variant='tonal'
                  color='secondary'
                  startIcon={<i className='tabler-users' />}
                >
                  Peserta ({metrics.totalParticipants})
                </Button>

                <Button
                  component={Link}
                  href={statusCfg.primaryActionHref(training.id)}
                  variant='contained'
                  color={statusCfg.color === 'error' ? 'secondary' : statusCfg.color}
                  startIcon={<i className={statusCfg.primaryActionIcon} />}
                >
                  {statusCfg.primaryActionLabel}
                </Button>
              </div>
            </div>

            <Divider className='my-5' />

            {/* Banner Kontekstual Berdasarkan Status */}
            <Alert severity={statusCfg.alertSeverity} icon={<i className={statusCfg.icon} />}>
              <Typography variant='subtitle2' fontWeight={600}>
                {statusCfg.headline}
              </Typography>
              <Typography variant='body2'>{statusCfg.description}</Typography>
            </Alert>
          </CardContent>
        </Card>
      </Grid>

      {/* 2. KPI Cards (Adaptif per Status) */}
      {kpiCards.map((card, idx) => (
        <Grid key={idx} size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card className='bs-full' sx={{ borderRadius: 2.5 }}>
            <CardContent className='flex items-center justify-between gap-4'>
              <div className='flex flex-col gap-1 min-w-0'>
                <Typography variant='body2' color='text.secondary'>
                  {card.title}
                </Typography>
                <Typography variant='h4' fontWeight={700} noWrap>
                  {card.value}
                </Typography>
                <Typography variant='caption' color='text.secondary' noWrap>
                  {card.subtitle}
                </Typography>
              </div>

              <CustomAvatar skin='light' color={card.color} size={46} variant='rounded'>
                <i className={`${card.icon} text-2xl`} />
              </CustomAvatar>
            </CardContent>
          </Card>
        </Grid>
      ))}

      {/* 3. Panel Kiri: Fokus Pelaksanaan / Rekap Akhir + Daftar Sesi */}
      <Grid size={{ xs: 12, lg: 7 }} className='flex flex-col gap-6'>
        {training.status === 'COMPLETED' ? (
          <Card sx={{ borderRadius: 2.5 }}>
            <CardHeader
              title='Rekap Capaian Akhir Kelas'
              subheader='Ringkasan kelulusan, sertifikasi, dan umpan balik peserta setelah kelas selesai.'
            />
            <CardContent className='flex flex-col gap-5'>
              <div>
                <div className='flex items-center justify-between mb-1.5'>
                  <Typography variant='body2' fontWeight={600}>
                    Persentase Kelulusan Peserta
                  </Typography>
                  <Typography variant='body2' fontWeight={700} color='success.main'>
                    {passRatePercent}% ({metrics.passedCount}/{metrics.assessedCount})
                  </Typography>
                </div>
                <LinearProgress
                  variant='determinate'
                  value={passRatePercent}
                  color='success'
                  className='bs-2.5 rounded'
                />
              </div>

              <div>
                <div className='flex items-center justify-between mb-1.5'>
                  <Typography variant='body2' fontWeight={600}>
                    Penerbitan Sertifikat Kelulusan
                  </Typography>
                  <Typography variant='body2' fontWeight={700} color='primary.main'>
                    {metrics.issuedCertificatesCount} / {metrics.totalParticipants} Peserta
                  </Typography>
                </div>
                <LinearProgress
                  variant='determinate'
                  value={
                    metrics.totalParticipants > 0
                      ? Math.round((metrics.issuedCertificatesCount / metrics.totalParticipants) * 100)
                      : 0
                  }
                  color='primary'
                  className='bs-2.5 rounded'
                />
              </div>

              <div className='flex flex-wrap gap-3 pt-2'>
                <Button
                  component={Link}
                  href={`/trainer/trainings/${training.id}/assessments`}
                  variant='tonal'
                  color='primary'
                  startIcon={<i className='tabler-clipboard-check' />}
                >
                  Rekap Penilaian
                </Button>
                <Button
                  component={Link}
                  href={`/trainer/trainings/${training.id}/certificates`}
                  variant='tonal'
                  color='success'
                  startIcon={<i className='tabler-certificate' />}
                >
                  Sertifikat Kelulusan
                </Button>
                <Button
                  component={Link}
                  href={`/trainer/trainings/${training.id}/evaluations`}
                  variant='tonal'
                  color='warning'
                  startIcon={<i className='tabler-star' />}
                >
                  Evaluasi Kelas
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card sx={{ borderRadius: 2.5 }}>
            <CardHeader
              title={
                highlightedSession?.status === 'ONGOING'
                  ? 'Sesi Sedang Berlangsung Saat Ini'
                  : 'Sesi Pertemuan Berikutnya'
              }
              subheader={
                highlightedSession
                  ? `Pertemuan ke-${highlightedSession.sessionNumber} • ${formatDateTime(highlightedSession.sessionDate)}`
                  : 'Belum ada sesi pertemuan yang dijadwalkan.'
              }
              action={
                highlightedSession && (
                  <Chip
                    size='small'
                    variant='tonal'
                    color={sessionStatusMap[highlightedSession.status].color}
                    label={sessionStatusMap[highlightedSession.status].label}
                  />
                )
              }
            />
            <CardContent>
              {highlightedSession ? (
                <div className='flex flex-col gap-4'>
                  <Box className='p-4 rounded-lg bg-actionHover'>
                    <Typography variant='h6' fontWeight={600}>
                      {highlightedSession.title}
                    </Typography>
                    <div className='flex flex-wrap items-center gap-4 mt-2 text-textSecondary'>
                      <span className='flex items-center gap-1.5 text-sm'>
                        <i className='tabler-map-pin text-base' />
                        {highlightedSession.location || 'Lokasi belum ditentukan'}
                      </span>
                      <span className='flex items-center gap-1.5 text-sm'>
                        <i className='tabler-user-check text-base' />
                        Hadir: {highlightedSession.presentCount} / {highlightedSession.totalParticipants}{' '}
                        peserta
                      </span>
                    </div>
                  </Box>

                  {highlightedSession.topics.length > 0 && (
                    <div className='flex flex-col gap-2'>
                      <Typography variant='subtitle2'>Susunan Materi Sesi Ini:</Typography>
                      {highlightedSession.topics.map(topic => (
                        <Box
                          key={topic.id}
                          className='flex items-center justify-between gap-3 p-3 rounded-lg border'
                          sx={{ borderColor: 'divider' }}
                        >
                          <div className='min-w-0'>
                            <Typography variant='body2' fontWeight={600} noWrap>
                              {topic.title}
                            </Typography>
                            <Typography variant='caption' color='text.secondary'>
                              Pemateri: {topic.instructorName || 'Tim Pengajar'}
                            </Typography>
                          </div>
                          <Chip
                            size='small'
                            variant='outlined'
                            label={`${topic.startTime} - ${topic.endTime}`}
                          />
                        </Box>
                      ))}
                    </div>
                  )}

                  <div className='flex flex-wrap justify-end gap-3 pt-1'>
                    <Button
                      component={Link}
                      href={`/trainer/trainings/${training.id}/schedule`}
                      variant='tonal'
                      color='secondary'
                      startIcon={<i className='tabler-calendar-time' />}
                    >
                      Semua Jadwal & Materi
                    </Button>
                    <Button
                      component={Link}
                      href={`/trainer/trainings/${training.id}/sessions`}
                      variant='contained'
                      color={highlightedSession.status === 'ONGOING' ? 'success' : 'primary'}
                      startIcon={<i className='tabler-user-check' />}
                    >
                      {highlightedSession.status === 'ONGOING'
                        ? 'Pantau Absensi Langsung'
                        : 'Buka Sesi & Absensi'}
                    </Button>
                  </div>
                </div>
              ) : (
                <Typography variant='body2' color='text.secondary'>
                  Admin belum menambahkan sesi pertemuan untuk kelas pelatihan ini.
                </Typography>
              )}
            </CardContent>
          </Card>
        )}

        {/* Daftar Ringkas Sesi Pertemuan */}
        <Card sx={{ borderRadius: 2.5 }}>
          <CardHeader
            title='Daftar Sesi Pertemuan'
            subheader={`${metrics.completedSessions} dari ${metrics.totalSessions} sesi selesai`}
            action={
              <Button
                component={Link}
                href={`/trainer/trainings/${training.id}/sessions`}
                size='small'
                variant='text'
              >
                Kelola Absensi
              </Button>
            }
          />
          <CardContent className='flex flex-col gap-3'>
            {recentSessions.length === 0 ? (
              <Typography variant='body2' color='text.secondary'>
                Belum ada jadwal sesi pada kelas ini.
              </Typography>
            ) : (
              recentSessions.map(session => {
                const sCfg = sessionStatusMap[session.status]
                return (
                  <Box
                    key={session.id}
                    className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border'
                    sx={{ borderColor: 'divider' }}
                  >
                    <div className='flex items-start gap-3 min-w-0'>
                      <CustomAvatar
                        skin='light'
                        color={sCfg.color}
                        size={36}
                        variant='rounded'
                      >
                        {session.sessionNumber}
                      </CustomAvatar>
                      <div className='min-w-0'>
                        <Typography variant='body2' fontWeight={600} noWrap>
                          {session.title}
                        </Typography>
                        <Typography variant='caption' color='text.secondary' display='block'>
                          {formatDateTime(session.sessionDate)} •{' '}
                          {session.location || 'Lokasi belum diatur'}
                        </Typography>
                      </div>
                    </div>

                    <div className='flex items-center gap-2 shrink-0'>
                      <Typography variant='caption' color='text.secondary'>
                        {session.presentCount}/{metrics.totalParticipants} hadir
                      </Typography>
                      <Chip size='small' variant='tonal' color={sCfg.color} label={sCfg.label} />
                    </div>
                  </Box>
                )
              })
            )}
          </CardContent>
        </Card>
      </Grid>

      {/* 4. Panel Kanan: Informasi Kelas & Tim Pengajar */}
      <Grid size={{ xs: 12, lg: 5 }} className='flex flex-col gap-6'>
        <Card sx={{ borderRadius: 2.5 }}>
          <CardHeader title='Informasi Pelaksanaan' />
          <CardContent className='flex flex-col gap-4'>
            <div className='grid grid-cols-2 gap-4'>
              <Box>
                <Typography variant='caption' color='text.secondary' display='block'>
                  Mulai Pelatihan
                </Typography>
                <Typography variant='body2' fontWeight={600}>
                  {formatDate(training.startDate)}
                </Typography>
              </Box>
              <Box>
                <Typography variant='caption' color='text.secondary' display='block'>
                  Selesai Pelatihan
                </Typography>
                <Typography variant='body2' fontWeight={600}>
                  {formatDate(training.endDate)}
                </Typography>
              </Box>
              <Box>
                <Typography variant='caption' color='text.secondary' display='block'>
                  Standar Kelulusan
                </Typography>
                <Typography variant='body2' fontWeight={600}>
                  Nilai Minimal {training.passingScore}
                </Typography>
              </Box>
              <Box>
                <Typography variant='caption' color='text.secondary' display='block'>
                  Sertifikat
                </Typography>
                <Typography variant='body2' fontWeight={600}>
                  {training.certificateEnabled ? 'Tersedia' : 'Tidak Tersedia'}
                </Typography>
              </Box>
            </div>

            {training.description && (
              <>
                <Divider />
                <div>
                  <Typography variant='subtitle2' className='mbe-1'>
                    Deskripsi Kelas
                  </Typography>
                  <Typography variant='body2' color='text.secondary' sx={{ whiteSpace: 'pre-line' }}>
                    {training.description}
                  </Typography>
                </div>
              </>
            )}

            {training.competencies.length > 0 && (
              <>
                <Divider />
                <div>
                  <Typography variant='subtitle2' className='mbe-2'>
                    Kompetensi yang Dicapai
                  </Typography>
                  <div className='flex flex-wrap gap-1.5'>
                    {training.competencies.map((comp, i) => (
                      <Chip key={i} size='small' variant='tonal' color='primary' label={comp} />
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Tim Pengajar Kelas */}
        <Card sx={{ borderRadius: 2.5 }}>
          <CardHeader
            title='Tim Pelatih Kelas'
            subheader={`${instructors.length} instruktur bertugas`}
          />
          <CardContent className='flex flex-col gap-3'>
            {instructors.map(inst => {
              const lead = inst.role === 'HEAD' || inst.isLead
              return (
                <Box
                  key={inst.id}
                  className='flex items-center justify-between gap-3 p-3 rounded-lg border'
                  sx={{ borderColor: 'divider' }}
                >
                  <div className='flex items-center gap-3 min-w-0'>
                    <CustomAvatar
                      src={inst.avatarUrl ?? undefined}
                      skin='light'
                      color={lead ? 'primary' : 'info'}
                      size={38}
                    >
                      {getInitials(inst.fullName)}
                    </CustomAvatar>
                    <div className='min-w-0'>
                      <Typography variant='body2' fontWeight={600} noWrap>
                        {inst.fullName}
                      </Typography>
                      <Typography variant='caption' color='text.secondary' noWrap display='block'>
                        {inst.roleNote || inst.specialization || 'Instruktur Pelatihan'}
                      </Typography>
                    </div>
                  </div>

                  <Chip
                    size='small'
                    variant='tonal'
                    color={lead ? 'primary' : 'info'}
                    label={lead ? 'Pelatih Utama' : 'Pembantu'}
                  />
                </Box>
              )
            })}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default TrainingOverviewView
