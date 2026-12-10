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

import { useParticipantLearning } from '@/hooks/participant/useParticipantLearning'
import type { ParticipantLearningWorkspaceDTO } from '@/services/participant/participantLearning.service'

type Props = {
  trainingId: string
  initialData?: ParticipantLearningWorkspaceDTO | null
}

const formatDateTime = (value?: string | null) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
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

const ParticipantLearningView = ({ trainingId, initialData = null }: Props) => {
  const {
    workspace,
    sessions,
    instructors,
    activeSession,
    selectedSessionId,
    setSelectedSessionId,
    loading,
    error,
    refetch
  } = useParticipantLearning(trainingId, initialData)

  if (loading && !workspace) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={150} />
        </Grid>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Skeleton variant='rounded' height={460} />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Skeleton variant='rounded' height={460} />
        </Grid>
      </Grid>
    )
  }

  if (error || !workspace) {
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
            <i className='tabler-lock text-3xl' />
          </Avatar>
          <div className='flex flex-col gap-1'>
            <Typography variant='h5'>Ruang Belajar Belum Dapat Diakses</Typography>
            <Typography variant='body2' color='text.secondary' className='max-w-[460px]'>
              {error || 'Terjadi kendala saat memuat data ruang belajar.'}
            </Typography>
          </div>
          <div className='flex flex-wrap items-center justify-center gap-2.5 pt-1'>
            <Button
              component={Link}
              href={`/participant/trainings/${trainingId}`}
              variant='tonal'
              color='secondary'
              startIcon={<i className='tabler-arrow-left' />}
            >
              Kembali ke Info Pelatihan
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

  const basePath = `/participant/trainings/${workspace.training.id}/learning`
  const isAttendanceOpen =
    Boolean(activeSession?.attendanceOpenedAt) && !activeSession?.attendanceClosedAt

  const isSessionAttended =
    activeSession?.userAttendance?.status === 'PRESENT' ||
    activeSession?.userAttendance?.status === 'LATE'

  const topicCount = activeSession?.materials.filter(m => m.type !== 'BREAK').length ?? 0

  return (
    <Grid container spacing={6}>
      {/* Hero Workspace Banner */}
      <Grid size={{ xs: 12 }}>
        <Card className='overflow-hidden border'>
          <Box
            className='p-6'
            sx={{
              background:
                'linear-gradient(120deg, var(--mui-palette-primary-lightOpacity) 0%, var(--mui-palette-info-lightOpacity) 55%, var(--mui-palette-background-paper) 100%)'
            }}
          >
            <div className='flex flex-wrap items-start justify-between gap-5'>
              <div className='flex max-w-[720px] flex-col gap-2.5'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Chip
                    size='small'
                    color='primary'
                    icon={<i className='tabler-hash' />}
                    label={workspace.training.code}
                  />
                  {workspace.training.batchLabel && (
                    <Chip
                      size='small'
                      variant='tonal'
                      color='secondary'
                      label={workspace.training.batchLabel}
                    />
                  )}
                  {workspace.training.categoryName && (
                    <Chip
                      size='small'
                      variant='tonal'
                      color='info'
                      label={workspace.training.categoryName}
                    />
                  )}
                  <Chip
                    size='small'
                    variant='outlined'
                    label={
                      workspace.training.method === 'ONLINE'
                        ? 'Online'
                        : workspace.training.method === 'HYBRID'
                          ? 'Hybrid'
                          : 'Tatap Muka'
                    }
                  />
                </div>

                <Typography variant='h4' fontWeight={700}>
                  {workspace.training.title}
                </Typography>

                <Typography variant='body2' color='text.secondary'>
                  Pilih sesi pembelajaran di panel samping untuk melihat agenda materi, jadwal
                  pelaksanaan, serta status kehadiran kamu.
                </Typography>
              </div>

              {/* Progress & Action Box */}
              <Card variant='outlined' className='min-w-[270px] bg-backgroundPaper sm:w-[320px]'>
                <CardContent className='flex flex-col gap-3 p-4'>
                  <div className='flex items-center justify-between'>
                    <Typography variant='subtitle2' fontWeight={700}>
                      Progres Kehadiran
                    </Typography>
                    <Chip
                      size='small'
                      color={workspace.participant.progressPercent >= 100 ? 'success' : 'primary'}
                      label={`${workspace.participant.progressPercent}%`}
                    />
                  </div>

                  <LinearProgress
                    variant='determinate'
                    value={workspace.participant.progressPercent}
                    color={workspace.participant.progressPercent >= 100 ? 'success' : 'primary'}
                    className='bs-2.5 rounded-full'
                  />

                  <Typography variant='caption' color='text.secondary'>
                    Tercatat hadir pada <strong>{workspace.participant.attendedSessions}</strong> dari{' '}
                    <strong>{workspace.participant.totalSessions}</strong> sesi pelatihan.
                  </Typography>

                  <div className='flex items-center gap-2 pt-1'>
                    <Button
                      component={Link}
                      href={`${basePath}/attendance`}
                      size='small'
                      variant='contained'
                      color='success'
                      fullWidth
                      startIcon={<i className='tabler-qrcode' />}
                    >
                      Absensi
                    </Button>
                    <Button
                      size='small'
                      variant='tonal'
                      color='secondary'
                      startIcon={<i className='tabler-refresh' />}
                      disabled={loading}
                      onClick={() => void refetch()}
                    >
                      Segarkan
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </Box>
        </Card>
      </Grid>

      {/* Kolom Kiri: Sesi Terpilih & Rundown Materi */}
      <Grid size={{ xs: 12, lg: 8 }} className='flex flex-col gap-6'>
        {activeSession ? (
          <>
            {/* Kartu Detail Sesi Aktif */}
            <Card className='border'>
              <CardContent className='flex flex-col gap-4 p-6'>
                <div className='flex flex-wrap items-start justify-between gap-4'>
                  <div className='flex items-start gap-3.5'>
                    <Avatar
                      variant='rounded'
                      className='bs-12 is-12 shrink-0'
                      sx={{
                        bgcolor: 'var(--mui-palette-primary-lightOpacity)',
                        color: 'var(--mui-palette-primary-main)'
                      }}
                    >
                      <Typography variant='h6' fontWeight={700} color='inherit'>
                        {activeSession.sessionNumber}
                      </Typography>
                    </Avatar>

                    <div className='flex flex-col gap-1'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <Typography variant='caption' fontWeight={700} color='primary.main'>
                          SESI {activeSession.sessionNumber}
                        </Typography>
                        <Chip
                          size='small'
                          variant='tonal'
                          color={
                            activeSession.status === 'ONGOING'
                              ? 'info'
                              : activeSession.status === 'COMPLETED'
                                ? 'success'
                                : 'secondary'
                          }
                          label={
                            activeSession.status === 'ONGOING'
                              ? 'Sedang Berlangsung'
                              : activeSession.status === 'COMPLETED'
                                ? 'Selesai'
                                : 'Terjadwal'
                          }
                        />
                      </div>

                      <Typography variant='h5' fontWeight={700}>
                        {activeSession.title}
                      </Typography>
                    </div>
                  </div>

                  {/* Badge / Tombol Kehadiran */}
                  {isSessionAttended ? (
                    <Chip
                      color='success'
                      variant='tonal'
                      icon={<i className='tabler-circle-check' />}
                      label={
                        activeSession.userAttendance?.status === 'LATE'
                          ? 'Hadir (Terlambat)'
                          : 'Sudah Hadir'
                      }
                    />
                  ) : isAttendanceOpen ? (
                    <Button
                      component={Link}
                      href={`${basePath}/attendance`}
                      variant='contained'
                      color='success'
                      size='small'
                      startIcon={<i className='tabler-checkup-list' />}
                    >
                      Isi Absensi
                    </Button>
                  ) : (
                    <Chip
                      variant='outlined'
                      color='secondary'
                      icon={<i className='tabler-clock' />}
                      label='Absensi Belum Dibuka'
                    />
                  )}
                </div>

                {/* Info Jadwal & Lokasi */}
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Box className='flex items-center gap-3 rounded-lg bg-actionHover p-3'>
                      <i className='tabler-calendar-time text-xl text-primary' />
                      <div className='min-w-0'>
                        <Typography variant='caption' color='text.secondary' className='block'>
                          Waktu Pelaksanaan
                        </Typography>
                        <Typography variant='body2' fontWeight={600} className='truncate'>
                          {formatDateTime(activeSession.sessionDate)}
                        </Typography>
                      </div>
                    </Box>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Box className='flex items-center gap-3 rounded-lg bg-actionHover p-3'>
                      <i className='tabler-map-pin text-xl text-info' />
                      <div className='min-w-0'>
                        <Typography variant='caption' color='text.secondary' className='block'>
                          Lokasi / Ruang Kelas
                        </Typography>
                        <Typography variant='body2' fontWeight={600} className='truncate'>
                          {activeSession.location || 'Menyesuaikan jadwal kelas'}
                        </Typography>
                      </div>
                    </Box>
                  </Grid>
                </Grid>

                {isAttendanceOpen && !isSessionAttended && (
                  <Alert
                    severity='success'
                    variant='outlined'
                    icon={<i className='tabler-broadcast' />}
                    action={
                      <Button
                        component={Link}
                        href={`${basePath}/attendance`}
                        color='success'
                        size='small'
                        variant='contained'
                      >
                        Absen Sekarang
                      </Button>
                    }
                  >
                    Presensi untuk sesi ini sedang dibuka. Silakan lakukan check-in kehadiran kamu.
                  </Alert>
                )}

                {activeSession.description && (
                  <>
                    <Divider />
                    <div className='flex flex-col gap-1'>
                      <Typography variant='subtitle2' fontWeight={700}>
                        Ringkasan Sesi
                      </Typography>
                      <Typography
                        variant='body2'
                        color='text.secondary'
                        className='whitespace-pre-line'
                      >
                        {activeSession.description}
                      </Typography>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Kartu Rundown & Materi */}
            <Card className='border'>
              <CardContent className='flex flex-col gap-4 p-6'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='flex items-center gap-2.5'>
                    <Avatar
                      variant='rounded'
                      className='bs-9 is-9'
                      sx={{
                        bgcolor: 'var(--mui-palette-info-lightOpacity)',
                        color: 'var(--mui-palette-info-main)'
                      }}
                    >
                      <i className='tabler-list-details text-xl' />
                    </Avatar>
                    <div>
                      <Typography variant='h6' fontWeight={700}>
                        Materi & Rundown Pembelajaran
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        {topicCount} topik materi pada sesi ini
                      </Typography>
                    </div>
                  </div>

                  <Button
                    component={Link}
                    href={`${basePath}/schedule`}
                    size='small'
                    variant='tonal'
                    color='secondary'
                    endIcon={<i className='tabler-chevron-right' />}
                  >
                    Jadwal Lengkap
                  </Button>
                </div>

                {activeSession.materials.length > 0 ? (
                  <div className='flex flex-col gap-3 pt-1'>
                    {activeSession.materials.map((mat, index) => {
                      const isBreak = mat.type === 'BREAK'

                      return (
                        <Box
                          key={mat.id}
                          className='rounded-xl border p-4 transition-all'
                          sx={{
                            bgcolor: isBreak
                              ? 'var(--mui-palette-action-hover)'
                              : 'var(--mui-palette-background-paper)',
                            borderColor: isBreak
                              ? 'var(--mui-palette-warning-lightOpacity)'
                              : 'var(--mui-palette-divider)'
                          }}
                        >
                          <div className='flex flex-wrap items-center justify-between gap-2'>
                            <div className='flex flex-wrap items-center gap-2.5'>
                              <Chip
                                size='small'
                                variant={isBreak ? 'tonal' : 'filled'}
                                color={isBreak ? 'warning' : 'primary'}
                                icon={
                                  <i
                                    className={isBreak ? 'tabler-coffee' : 'tabler-clock-hour-4'}
                                  />
                                }
                                label={`${mat.startTime} – ${mat.endTime}`}
                              />
                              <Typography variant='subtitle2' fontWeight={700}>
                                {!isBreak && `${index + 1}. `}
                                {mat.title}
                              </Typography>
                            </div>

                            {mat.durationMinutes > 0 && (
                              <Chip
                                size='small'
                                variant='outlined'
                                label={`${mat.durationMinutes} mnt`}
                              />
                            )}
                          </div>

                          {mat.description && (
                            <Typography
                              variant='body2'
                              color='text.secondary'
                              className='mt-2'
                            >
                              {mat.description}
                            </Typography>
                          )}

                          {!isBreak && mat.instructorName && (
                            <div className='mt-2.5 flex items-center gap-1.5 text-xs font-medium text-primary'>
                              <i className='tabler-user-check text-sm' />
                              <span>Pemateri: {mat.instructorName}</span>
                            </div>
                          )}
                        </Box>
                      )
                    })}
                  </div>
                ) : (
                  <Box className='rounded-xl border border-dashed p-8 text-center'>
                    <Typography variant='body2' fontWeight={600}>
                      Rundown Sesi Belum Tersedia
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      Materi dan susunan waktu untuk sesi ini akan tampil setelah dijadwalkan.
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <Card className='border'>
            <CardContent className='flex flex-col items-center gap-2 py-12 text-center'>
              <Typography variant='h6'>Belum Ada Sesi Pembelajaran</Typography>
              <Typography variant='body2' color='text.secondary'>
                Sesi kelas untuk pelatihan ini belum dijadwalkan.
              </Typography>
            </CardContent>
          </Card>
        )}
      </Grid>

      {/* Kolom Kanan: Daftar Sesi & Tim Instruktur */}
      <Grid size={{ xs: 12, lg: 4 }} className='flex flex-col gap-6'>
        <Card className='border'>
          <CardContent className='flex flex-col gap-3.5 p-5'>
            <div className='flex items-center justify-between'>
              <Typography variant='h6' fontWeight={700}>
                Daftar Sesi
              </Typography>
              <Chip size='small' variant='tonal' color='primary' label={`${sessions.length} Sesi`} />
            </div>

            {sessions.length > 0 ? (
              <div className='flex flex-col gap-2.5'>
                {sessions.map(s => {
                  const isSelected = s.id === activeSession?.id
                  const attended =
                    s.userAttendance?.status === 'PRESENT' || s.userAttendance?.status === 'LATE'

                  return (
                    <Box
                      key={s.id}
                      onClick={() => setSelectedSessionId(s.id)}
                      role='button'
                      tabIndex={0}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setSelectedSessionId(s.id)
                        }
                      }}
                      className='flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition-all'
                      sx={{
                        borderColor: isSelected
                          ? 'var(--mui-palette-primary-main)'
                          : 'var(--mui-palette-divider)',
                        bgcolor: isSelected
                          ? 'var(--mui-palette-primary-lightOpacity)'
                          : 'var(--mui-palette-background-paper)',
                        '&:hover': {
                          borderColor: 'var(--mui-palette-primary-main)'
                        }
                      }}
                    >
                      <div className='flex min-w-0 flex-1 items-center gap-3'>
                        <Avatar
                          variant='rounded'
                          className='bs-9 is-9 shrink-0'
                          sx={{
                            bgcolor: isSelected
                              ? 'var(--mui-palette-primary-main)'
                              : 'var(--mui-palette-action-hover)',
                            color: isSelected
                              ? 'var(--mui-palette-primary-contrastText)'
                              : 'var(--mui-palette-text-primary)'
                          }}
                        >
                          <Typography variant='body2' fontWeight={700} color='inherit'>
                            {s.sessionNumber}
                          </Typography>
                        </Avatar>

                        <div className='min-w-0 flex-1'>
                          <Typography variant='caption' color='text.secondary' className='block'>
                            Sesi {s.sessionNumber}
                          </Typography>
                          <Typography variant='body2' fontWeight={700} className='truncate'>
                            {s.title}
                          </Typography>
                        </div>
                      </div>

                      {attended ? (
                        <Chip size='small' color='success' variant='tonal' label='Hadir' />
                      ) : s.status === 'ONGOING' ? (
                        <Chip size='small' color='info' label='Aktif' />
                      ) : s.status === 'COMPLETED' ? (
                        <Chip size='small' color='secondary' variant='tonal' label='Selesai' />
                      ) : (
                        <Chip size='small' variant='outlined' label='Jadwal' />
                      )}
                    </Box>
                  )
                })}
              </div>
            ) : (
              <Typography variant='body2' color='text.secondary'>
                Belum ada sesi.
              </Typography>
            )}
          </CardContent>
        </Card>

        <Card className='border'>
          <CardContent className='flex flex-col gap-4 p-5'>
            <Typography variant='h6' fontWeight={700}>
              Instruktur Kelas
            </Typography>

            {instructors.length > 0 ? (
              <div className='flex flex-col gap-3.5'>
                {instructors.map(inst => (
                  <div key={inst.id} className='flex items-start gap-3'>
                    <Avatar
                      src={inst.avatarUrl || undefined}
                      alt={inst.fullName}
                      className='bs-10 is-10'
                    >
                      {getInitials(inst.fullName)}
                    </Avatar>
                    <div className='min-w-0 flex-1'>
                      <div className='flex flex-wrap items-center gap-1.5'>
                        <Typography variant='body2' fontWeight={700} className='truncate'>
                          {inst.fullName}
                        </Typography>
                        {inst.isLead && (
                          <Chip
                            size='small'
                            variant='tonal'
                            color='primary'
                            label='Koordinator'
                          />
                        )}
                      </div>
                      <Typography variant='caption' color='text.secondary' className='block truncate'>
                        {inst.specialization || inst.position || 'Instruktur Pelatihan'}
                      </Typography>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Typography variant='body2' color='text.secondary'>
                Belum ada instruktur terdaftar.
              </Typography>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default ParticipantLearningView
