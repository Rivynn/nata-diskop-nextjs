'use client'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import { useParticipantTrainingDetail } from '@/hooks/participant/useParticipantTrainingDetail'
import type { ParticipantTrainingDetailDTO } from '@/services/participant/participantTrainingDetail.service'
import type { ThemeColor } from '@core/types'

type Props = {
  trainingId: string
  initialData?: ParticipantTrainingDetailDTO | null
}

const trainingStatusMap: Record<string, { label: string; color: ThemeColor }> = {
  OPEN: { label: 'Pendaftaran Dibuka', color: 'primary' },
  ONGOING: { label: 'Sedang Berlangsung', color: 'info' },
  COMPLETED: { label: 'Selesai', color: 'success' },
  CANCELLED: { label: 'Dibatalkan', color: 'error' },
  DRAFT: { label: 'Draft', color: 'secondary' }
}

const registrationStatusMap: Record<string, { label: string; color: ThemeColor }> = {
  PENDING: { label: 'Menunggu Verifikasi', color: 'warning' },
  APPROVED: { label: 'Diterima', color: 'success' },
  REJECTED: { label: 'Ditolak', color: 'error' },
  WAITLISTED: { label: 'Daftar Tunggu', color: 'info' },
  CANCELLED: { label: 'Dibatalkan', color: 'secondary' }
}

const formatDate = (value?: string | null) => {
  if (!value) return 'Menyusul'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Menyusul'
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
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

const ParticipantTrainingDetailView = ({ trainingId, initialData = null }: Props) => {
  const { training, loading, error, refetch } = useParticipantTrainingDetail(trainingId, initialData)

  if (loading && !training) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={220} />
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Skeleton variant='rounded' height={360} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Skeleton variant='rounded' height={360} />
        </Grid>
      </Grid>
    )
  }

  if (error || !training) {
    return (
      <Card>
        <CardContent className='flex flex-col items-center gap-4 py-12 text-center'>
          <Avatar
            variant='rounded'
            className='bs-14 is-14'
            sx={{
              bgcolor: 'var(--mui-palette-error-lightOpacity)',
              color: 'var(--mui-palette-error-main)'
            }}
          >
            <i className='tabler-alert-triangle text-3xl' />
          </Avatar>
          <Typography variant='h6'>Informasi Pelatihan Tidak Dapat Dimuat</Typography>
          <Typography variant='body2' color='text.secondary'>
            {error || 'Data pelatihan tidak ditemukan.'}
          </Typography>
          <div className='flex items-center gap-3'>
            <Button component={Link} href='/participant/trainings' variant='tonal' color='secondary'>
              Kembali ke Pelatihan Saya
            </Button>
            <Button variant='contained' onClick={() => void refetch()}>
              Coba Lagi
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const statusBadge = trainingStatusMap[training.status] ?? {
    label: training.status,
    color: 'secondary' as ThemeColor
  }

  const regBadge = training.enrollment.registrationStatus
    ? registrationStatusMap[training.enrollment.registrationStatus] ?? {
    label: training.enrollment.registrationStatus,
    color: 'secondary' as ThemeColor
  }
    : null

  const learningBasePath = `/participant/trainings/${training.id}/learning`

  return (
    <Grid container spacing={6}>
      {/* Breadcrumb & Tombol Aksi */}
      <Grid size={{ xs: 12 }}>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <Breadcrumbs aria-label='breadcrumb'>
            <Link href='/participant/trainings' className='text-textSecondary hover:text-primary'>
              Pelatihan Saya
            </Link>
            <Typography color='text.primary' fontWeight={600}>
              {training.code}
            </Typography>
          </Breadcrumbs>

          <div className='flex flex-wrap items-center gap-2'>
            <Button
              variant='tonal'
              color='secondary'
              size='small'
              startIcon={<i className='tabler-refresh' />}
              disabled={loading}
              onClick={() => void refetch()}
            >
              Muat Ulang
            </Button>

            {training.enrollment.canAccessWorkspace ? (
              <Button
                component={Link}
                href={learningBasePath}
                variant='contained'
                size='small'
                startIcon={<i className='tabler-door-enter' />}
                endIcon={<i className='tabler-arrow-right' />}
              >
                Masuk Ruang Belajar
              </Button>
            ) : (
              <Button
                component={Link}
                href='/participant/catalog'
                variant='tonal'
                size='small'
                startIcon={<i className='tabler-compass' />}
              >
                Lihat Katalog
              </Button>
            )}
          </div>
        </div>
      </Grid>

      {/* Banner Status Pendaftaran bila belum disetujui */}
      {training.enrollment.registrationStatus === 'PENDING' && (
        <Grid size={{ xs: 12 }}>
          <Alert severity='info' icon={<i className='tabler-hourglass' />}>
            Pendaftaran kamu dengan kode <strong>{training.enrollment.registrationCode}</strong>{' '}
            sedang menunggu verifikasi admin. Ruang belajar akan terbuka otomatis setelah pendaftaran
            disetujui.
          </Alert>
        </Grid>
      )}

      {training.enrollment.registrationStatus === 'REJECTED' && (
        <Grid size={{ xs: 12 }}>
          <Alert severity='error'>
            Pendaftaran kamu pada pelatihan ini ditolak.
            {training.enrollment.rejectionReason
              ? ` Alasan: ${training.enrollment.rejectionReason}`
              : ''}
          </Alert>
        </Grid>
      )}

      {/* Hero Header Pelatihan */}
      <Grid size={{ xs: 12 }}>
        <Card className='overflow-hidden'>
          {training.coverUrl && (
            <div className='relative max-bs-[260px] w-full overflow-hidden'>
              <img
                src={training.coverUrl}
                alt={training.title}
                className='h-full w-full object-cover'
              />
            </div>
          )}

          <CardContent className='flex flex-col gap-4 p-6'>
            <div className='flex flex-wrap items-center gap-2'>
              <Chip size='small' label={statusBadge.label} color={statusBadge.color} />
              {training.categoryName && (
                <Chip
                  size='small'
                  variant='tonal'
                  color='primary'
                  label={training.categoryName}
                />
              )}
              {training.batchLabel && (
                <Chip size='small' variant='outlined' label={training.batchLabel} />
              )}
              {regBadge && (
                <Chip
                  size='small'
                  variant='tonal'
                  color={regBadge.color}
                  icon={<i className='tabler-ticket' />}
                  label={`Status Pendaftaran: ${regBadge.label}`}
                />
              )}
            </div>

            <div className='flex flex-col gap-2'>
              <Typography variant='h4'>{training.title}</Typography>
              <Typography variant='body1' color='text.secondary'>
                {training.shortDescription}
              </Typography>
            </div>

            {/* Metadata Cepat */}
            <Grid container spacing={3} className='pt-2'>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <div className='flex items-center gap-3 rounded-lg bg-actionHover p-3'>
                  <Avatar
                    variant='rounded'
                    className='bs-9 is-9'
                    sx={{
                      bgcolor: 'var(--mui-palette-background-paper)',
                      color: 'var(--mui-palette-primary-main)'
                    }}
                  >
                    <i className='tabler-calendar-event' />
                  </Avatar>
                  <div className='min-w-0'>
                    <Typography variant='caption' color='text.secondary' className='block'>
                      Periode Pelaksanaan
                    </Typography>
                    <Typography variant='body2' fontWeight={600} className='truncate'>
                      {formatDate(training.startDate)} – {formatDate(training.endDate)}
                    </Typography>
                  </div>
                </div>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <div className='flex items-center gap-3 rounded-lg bg-actionHover p-3'>
                  <Avatar
                    variant='rounded'
                    className='bs-9 is-9'
                    sx={{
                      bgcolor: 'var(--mui-palette-background-paper)',
                      color: 'var(--mui-palette-info-main)'
                    }}
                  >
                    <i className='tabler-device-laptop' />
                  </Avatar>
                  <div className='min-w-0'>
                    <Typography variant='caption' color='text.secondary' className='block'>
                      Metode & Tingkat
                    </Typography>
                    <Typography variant='body2' fontWeight={600} className='truncate'>
                      {training.method === 'ONLINE'
                        ? 'Online'
                        : training.method === 'HYBRID'
                          ? 'Hybrid'
                          : 'Tatap Muka'}{' '}
                      • {training.level}
                    </Typography>
                  </div>
                </div>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <div className='flex items-center gap-3 rounded-lg bg-actionHover p-3'>
                  <Avatar
                    variant='rounded'
                    className='bs-9 is-9'
                    sx={{
                      bgcolor: 'var(--mui-palette-background-paper)',
                      color: 'var(--mui-palette-success-main)'
                    }}
                  >
                    <i className='tabler-users' />
                  </Avatar>
                  <div className='min-w-0'>
                    <Typography variant='caption' color='text.secondary' className='block'>
                      Peserta Terdaftar
                    </Typography>
                    <Typography variant='body2' fontWeight={600}>
                      {training.participantCount} / {training.quota} Peserta
                    </Typography>
                  </div>
                </div>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <div className='flex items-center gap-3 rounded-lg bg-actionHover p-3'>
                  <Avatar
                    variant='rounded'
                    className='bs-9 is-9'
                    sx={{
                      bgcolor: 'var(--mui-palette-background-paper)',
                      color: 'var(--mui-palette-warning-main)'
                    }}
                  >
                    <i className='tabler-award' />
                  </Avatar>
                  <div className='min-w-0'>
                    <Typography variant='caption' color='text.secondary' className='block'>
                      Syarat Kelulusan
                    </Typography>
                    <Typography variant='body2' fontWeight={600}>
                      Minimal Nilai {training.passingScore}
                    </Typography>
                  </div>
                </div>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Grid>

      {/* Kolom Kiri: Deskripsi, Kompetensi, Kurikulum, Jadwal Sesi */}
      <Grid size={{ xs: 12, lg: 8 }} className='flex flex-col gap-6'>
        <Card>
          <CardContent className='flex flex-col gap-4 p-6'>
            <Typography variant='h5'>Deskripsi Pelatihan</Typography>
            <Typography variant='body2' color='text.secondary' className='whitespace-pre-line'>
              {training.description || training.shortDescription}
            </Typography>

            {training.targetAudience && (
              <>
                <Divider />
                <div>
                  <Typography variant='subtitle2' fontWeight={700} className='mb-1'>
                    Sasaran Peserta
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    {training.targetAudience}
                  </Typography>
                </div>
              </>
            )}

            {training.competencies.length > 0 && (
              <>
                <Divider />
                <div>
                  <Typography variant='subtitle2' fontWeight={700} className='mb-2'>
                    Kompetensi yang Dipelajari
                  </Typography>
                  <div className='flex flex-wrap gap-2'>
                    {training.competencies.map((comp, idx) => (
                      <Chip
                        key={idx}
                        size='small'
                        variant='tonal'
                        color='primary'
                        icon={<i className='tabler-check' />}
                        label={comp}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            {(training.benefits.length > 0 || training.requirements.length > 0) && (
              <>
                <Divider />
                <Grid container spacing={4}>
                  {training.benefits.length > 0 && (
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant='subtitle2' fontWeight={700} className='mb-2'>
                        Manfaat Pelatihan
                      </Typography>
                      <ul className='flex flex-col gap-1.5 ps-4 text-sm text-textSecondary'>
                        {training.benefits.map((b, i) => (
                          <li key={i} className='list-disc'>
                            {b}
                          </li>
                        ))}
                      </ul>
                    </Grid>
                  )}

                  {training.requirements.length > 0 && (
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant='subtitle2' fontWeight={700} className='mb-2'>
                        Persyaratan Peserta
                      </Typography>
                      <ul className='flex flex-col gap-1.5 ps-4 text-sm text-textSecondary'>
                        {training.requirements.map((r, i) => (
                          <li key={i} className='list-disc'>
                            {r}
                          </li>
                        ))}
                      </ul>
                    </Grid>
                  )}
                </Grid>
              </>
            )}
          </CardContent>
        </Card>

        {/* Daftar Sesi Pelatihan */}
        <Card>
          <CardContent className='flex flex-col gap-4 p-6'>
            <div className='flex items-center justify-between gap-2'>
              <Typography variant='h5'>Rangkaian Sesi Pelatihan</Typography>
              {training.enrollment.canAccessWorkspace && (
                <Button
                  component={Link}
                  href={`${learningBasePath}/schedule`}
                  size='small'
                  variant='text'
                >
                  Lihat Detail Jadwal
                </Button>
              )}
            </div>

            {training.sessions.length > 0 ? (
              <div className='flex flex-col gap-3'>
                {training.sessions.map(session => {
                  const isPresent =
                    session.attendanceStatus === 'PRESENT' ||
                    session.attendanceStatus === 'LATE'

                  return (
                    <Box
                      key={session.id}
                      className='flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5'
                    >
                      <div className='flex items-center gap-3'>
                        <Avatar
                          variant='rounded'
                          className='bs-9 is-9'
                          sx={{
                            bgcolor: isPresent
                              ? 'var(--mui-palette-success-lightOpacity)'
                              : 'var(--mui-palette-primary-lightOpacity)',
                            color: isPresent
                              ? 'var(--mui-palette-success-main)'
                              : 'var(--mui-palette-primary-main)'
                          }}
                        >
                          <Typography variant='body2' fontWeight={700}>
                            {session.sessionNumber}
                          </Typography>
                        </Avatar>

                        <div>
                          <Typography variant='body2' fontWeight={700}>
                            {session.title}
                          </Typography>
                          <Typography variant='caption' color='text.secondary'>
                            {formatDate(session.sessionDate)}
                            {session.location ? ` • ${session.location}` : ''}
                          </Typography>
                        </div>
                      </div>

                      <div className='flex items-center gap-2'>
                        {isPresent ? (
                          <Chip size='small' color='success' variant='tonal' label='Hadir' />
                        ) : session.status === 'ONGOING' ? (
                          <Chip size='small' color='info' label='Sedang Berlangsung' />
                        ) : session.status === 'COMPLETED' ? (
                          <Chip size='small' color='secondary' variant='tonal' label='Selesai' />
                        ) : (
                          <Chip size='small' variant='outlined' label='Terjadwal' />
                        )}
                      </div>
                    </Box>
                  )
                })}
              </div>
            ) : (
              <Typography variant='body2' color='text.secondary'>
                Jadwal sesi pertemuan belum dipublikasikan oleh penyelenggara.
              </Typography>
            )}
          </CardContent>
        </Card>
      </Grid>

      {/* Kolom Kanan: Progres Belajar & Tim Pelatih */}
      <Grid size={{ xs: 12, lg: 4 }} className='flex flex-col gap-6'>
        {/* Kartu Progres & Akses Ruang Belajar */}
        <Card>
          <CardContent className='flex flex-col gap-4 p-6'>
            <Typography variant='h5'>Progres Saya</Typography>

            <div className='flex flex-col gap-2'>
              <div className='flex items-center justify-between'>
                <Typography variant='body2' color='text.secondary'>
                  Kehadiran ({training.progress.attendedSessions}/
                  {training.progress.totalSessions} Sesi)
                </Typography>
                <Typography variant='body2' fontWeight={700} color='primary.main'>
                  {training.progress.progressPercent}%
                </Typography>
              </div>
              <LinearProgress
                variant='determinate'
                value={training.progress.progressPercent}
                color={training.progress.progressPercent >= 100 ? 'success' : 'primary'}
                className='bs-2 rounded'
              />
            </div>

            <Divider />

            <div className='flex flex-col gap-2.5 text-sm'>
              <div className='flex items-center justify-between'>
                <span className='text-textSecondary'>Kode Pendaftaran</span>
                <span className='font-semibold'>
                  {training.enrollment.registrationCode || '-'}
                </span>
              </div>

              <div className='flex items-center justify-between'>
                <span className='text-textSecondary'>Nilai Akhir</span>
                <span className='font-semibold'>
                  {training.progress.finalScore !== null
                    ? `${training.progress.finalScore}${
                      training.progress.gradeLabel ? ` (${training.progress.gradeLabel})` : ''
                    }`
                    : 'Belum dinilai'}
                </span>
              </div>

              <div className='flex items-center justify-between'>
                <span className='text-textSecondary'>Sertifikat</span>
                <span className='font-semibold'>
                  {training.progress.certificateStatus === 'ISSUED'
                    ? training.progress.certificateNumber || 'Terbit'
                    : 'Belum terbit'}
                </span>
              </div>
            </div>

            {training.enrollment.canAccessWorkspace && (
              <div className='flex flex-col gap-2 pt-2'>
                <Button
                  component={Link}
                  href={learningBasePath}
                  fullWidth
                  variant='contained'
                  startIcon={<i className='tabler-book-2' />}
                >
                  Materi & Pembelajaran
                </Button>
                <Button
                  component={Link}
                  href={`${learningBasePath}/attendance`}
                  fullWidth
                  variant='tonal'
                  color='info'
                  startIcon={<i className='tabler-qrcode' />}
                >
                  Absensi Kehadiran
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tim Pelatih */}
        <Card>
          <CardContent className='flex flex-col gap-4 p-6'>
            <Typography variant='h5'>Tim Pelatih</Typography>

            {training.instructors.length > 0 ? (
              <div className='flex flex-col gap-3.5'>
                {training.instructors.map(inst => (
                  <div key={inst.id} className='flex items-start gap-3'>
                    <Avatar src={inst.avatarUrl || undefined} alt={inst.fullName}>
                      {getInitials(inst.fullName)}
                    </Avatar>
                    <div className='min-w-0 flex-1'>
                      <div className='flex flex-wrap items-center gap-1.5'>
                        <Typography variant='body2' fontWeight={700} className='truncate'>
                          {inst.fullName}
                        </Typography>
                        {inst.isLead && (
                          <Chip size='small' variant='tonal' color='primary' label='Koordinator' />
                        )}
                      </div>
                      <Typography variant='caption' color='text.secondary' className='block'>
                        {inst.specialization || inst.position || 'Instruktur Pelatihan'}
                      </Typography>
                      {inst.institution && (
                        <Typography variant='caption' color='text.disabled' className='block'>
                          {inst.institution}
                        </Typography>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Typography variant='body2' color='text.secondary'>
                Daftar pelatih akan segera diumumkan.
              </Typography>
            )}

            {training.vendorName && (
              <>
                <Divider />
                <div>
                  <Typography variant='caption' color='text.secondary' className='block'>
                    Mitra Penyelenggara
                  </Typography>
                  <Typography variant='body2' fontWeight={600}>
                    {training.vendorName}
                  </Typography>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default ParticipantTrainingDetailView
