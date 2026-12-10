'use client'

import { useMemo, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import FormControl from '@mui/material/FormControl'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import { useParticipantLearning } from '@/hooks/participant/useParticipantLearning'
import type { ParticipantLearningWorkspaceDTO } from '@/services/participant/participantLearning.service'
import type { ThemeColor } from '@core/types'

type Props = {
  trainingId: string
  initialData?: ParticipantLearningWorkspaceDTO | null
}

const sessionStatusMap: Record<string, { label: string; color: ThemeColor; icon: string }> = {
  ONGOING: { label: 'Sedang Berlangsung', color: 'info', icon: 'tabler-broadcast' },
  SCHEDULED: { label: 'Terjadwal', color: 'primary', icon: 'tabler-calendar-clock' },
  COMPLETED: { label: 'Selesai', color: 'success', icon: 'tabler-circle-check' },
  CANCELLED: { label: 'Dibatalkan', color: 'error', icon: 'tabler-circle-x' }
}

const formatFullDate = (value?: string | null) => {
  if (!value) return 'Jadwal menyusul'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Jadwal menyusul'

  return date.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

const formatTime = (value?: string | null) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

const ParticipantLearningScheduleView = ({ trainingId, initialData = null }: Props) => {
  const { workspace, sessions, loading, error, refetch } = useParticipantLearning(
    trainingId,
    initialData
  )

  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState<string>('')

  const summary = useMemo(() => {
    const totalSessions = sessions.length
    const completedCount = sessions.filter(s => s.status === 'COMPLETED').length
    const ongoingCount = sessions.filter(s => s.status === 'ONGOING').length
    const upcomingCount = sessions.filter(s => s.status === 'SCHEDULED').length
    const totalMinutes = sessions.reduce(
      (acc, s) =>
        acc +
        s.materials
          .filter(m => m.type !== 'BREAK')
          .reduce((sum, m) => sum + (m.durationMinutes || 0), 0),
      0
    )

    return {
      totalSessions,
      completedCount,
      ongoingCount,
      upcomingCount,
      totalHours: Math.round((totalMinutes / 60) * 10) / 10
    }
  }, [sessions])

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    return sessions.filter(session => {
      const matchStatus = statusFilter === 'ALL' || session.status === statusFilter
      const matchMaterial = session.materials.some(
        m =>
          m.title.toLowerCase().includes(q) ||
          (m.instructorName ?? '').toLowerCase().includes(q) ||
          (m.description ?? '').toLowerCase().includes(q)
      )
      const matchQuery =
        !q ||
        session.title.toLowerCase().includes(q) ||
        (session.location ?? '').toLowerCase().includes(q) ||
        (session.description ?? '').toLowerCase().includes(q) ||
        matchMaterial

      return matchStatus && matchQuery
    })
  }, [sessions, statusFilter, searchQuery])

  if (loading && !workspace) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={150} />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={480} />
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
            <i className='tabler-calendar-off text-3xl' />
          </Avatar>
          <div className='flex flex-col gap-1'>
            <Typography variant='h5'>Jadwal Sesi Belum Dapat Dimuat</Typography>
            <Typography variant='body2' color='text.secondary' className='max-w-[460px]'>
              {error || 'Terjadi kendala saat memuat jadwal pelatihan.'}
            </Typography>
          </div>
          <div className='flex flex-wrap items-center justify-center gap-2.5'>
            <Button
              component={Link}
              href={`/participant/trainings/${trainingId}`}
              variant='tonal'
              color='secondary'
            >
              Kembali ke Info Pelatihan
            </Button>
            <Button variant='contained' onClick={() => void refetch()}>
              Muat Ulang
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const learningBasePath = `/participant/trainings/${workspace.training.id}/learning`

  return (
    <Grid container spacing={6}>
      {/* Header Banner */}
      <Grid size={{ xs: 12 }}>
        <Card className='overflow-hidden border'>
          <Box
            className='p-6'
            sx={{
              background:
                'linear-gradient(120deg, var(--mui-palette-info-lightOpacity) 0%, var(--mui-palette-primary-lightOpacity) 55%, var(--mui-palette-background-paper) 100%)'
            }}
          >
            <div className='flex flex-wrap items-start justify-between gap-4'>
              <div className='flex flex-col gap-2'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Chip size='small' color='primary' label={workspace.training.code} />
                  {workspace.training.batchLabel && (
                    <Chip
                      size='small'
                      variant='tonal'
                      color='secondary'
                      label={workspace.training.batchLabel}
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
                  Jadwal & Rundown Sesi
                </Typography>

                <Typography variant='body2' color='text.secondary'>
                  {workspace.training.title} • Rincian seluruh pertemuan, lokasi kelas, dan agenda
                  materi.
                </Typography>
              </div>

              <div className='flex flex-wrap items-center gap-2'>
                <Button
                  component={Link}
                  href={learningBasePath}
                  variant='tonal'
                  color='secondary'
                  size='small'
                  startIcon={<i className='tabler-book-2' />}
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

            {/* Ringkasan Statistik Jadwal */}
            <Grid container spacing={3} className='mt-3'>
              <Grid size={{ xs: 6, sm: 3 }}>
                <Box className='rounded-xl border bg-backgroundPaper p-3.5'>
                  <Typography variant='caption' color='text.secondary' className='block'>
                    Total Pertemuan
                  </Typography>
                  <Typography variant='h5' fontWeight={700}>
                    {summary.totalSessions} Sesi
                  </Typography>
                </Box>
              </Grid>

              <Grid size={{ xs: 6, sm: 3 }}>
                <Box className='rounded-xl border bg-backgroundPaper p-3.5'>
                  <Typography variant='caption' color='text.secondary' className='block'>
                    Sesi Selesai
                  </Typography>
                  <Typography variant='h5' fontWeight={700} color='success.main'>
                    {summary.completedCount} Sesi
                  </Typography>
                </Box>
              </Grid>

              <Grid size={{ xs: 6, sm: 3 }}>
                <Box className='rounded-xl border bg-backgroundPaper p-3.5'>
                  <Typography variant='caption' color='text.secondary' className='block'>
                    Sesi Mendatang
                  </Typography>
                  <Typography variant='h5' fontWeight={700} color='primary.main'>
                    {summary.upcomingCount + summary.ongoingCount} Sesi
                  </Typography>
                </Box>
              </Grid>

              <Grid size={{ xs: 6, sm: 3 }}>
                <Box className='rounded-xl border bg-backgroundPaper p-3.5'>
                  <Typography variant='caption' color='text.secondary' className='block'>
                    Total Durasi Materi
                  </Typography>
                  <Typography variant='h5' fontWeight={700} color='info.main'>
                    {summary.totalHours} Jam
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </Box>
        </Card>
      </Grid>

      {/* Filter & Pencarian */}
      <Grid size={{ xs: 12 }}>
        <Card className='border'>
          <CardContent className='flex flex-wrap items-center justify-between gap-3 py-4'>
            <CustomTextField
              placeholder='Cari judul sesi, materi, lokasi, atau pemateri...'
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className='max-sm:w-full sm:is-[340px]'
            />

            <div className='flex flex-wrap items-center gap-2.5'>
              <FormControl size='small' className='min-is-44'>
                <Select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  displayEmpty
                >
                  <MenuItem value='ALL'>Semua Status Sesi</MenuItem>
                  <MenuItem value='ONGOING'>Sedang Berlangsung</MenuItem>
                  <MenuItem value='SCHEDULED'>Terjadwal</MenuItem>
                  <MenuItem value='COMPLETED'>Selesai</MenuItem>
                  <MenuItem value='CANCELLED'>Dibatalkan</MenuItem>
                </Select>
              </FormControl>

              {(statusFilter !== 'ALL' || searchQuery.trim().length > 0) && (
                <Button
                  size='small'
                  variant='text'
                  color='secondary'
                  onClick={() => {
                    setStatusFilter('ALL')
                    setSearchQuery('')
                  }}
                >
                  Reset
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </Grid>

      {/* Timeline Daftar Sesi */}
      <Grid size={{ xs: 12 }}>
        {filteredSessions.length > 0 ? (
          <div className='flex flex-col gap-5'>
            {filteredSessions.map(session => {
              const badge = sessionStatusMap[session.status] ?? {
                label: session.status,
                color: 'secondary' as ThemeColor,
                icon: 'tabler-calendar'
              }

              const isPresent =
                session.userAttendance?.status === 'PRESENT' ||
                session.userAttendance?.status === 'LATE'

              const isAttendanceOpen =
                Boolean(session.attendanceOpenedAt) && !session.attendanceClosedAt

              const sessionTime = formatTime(session.sessionDate)

              return (
                <Card
                  key={session.id}
                  className='overflow-hidden border transition-shadow hover:shadow-md'
                >
                  <CardContent className='flex flex-col gap-4 p-6'>
                    {/* Header Sesi */}
                    <div className='flex flex-wrap items-start justify-between gap-4'>
                      <div className='flex items-start gap-3.5'>
                        <Avatar
                          variant='rounded'
                          className='bs-12 is-12 shrink-0'
                          sx={{
                            bgcolor:
                              session.status === 'ONGOING'
                                ? 'var(--mui-palette-info-main)'
                                : isPresent
                                  ? 'var(--mui-palette-success-lightOpacity)'
                                  : 'var(--mui-palette-primary-lightOpacity)',
                            color:
                              session.status === 'ONGOING'
                                ? 'var(--mui-palette-info-contrastText)'
                                : isPresent
                                  ? 'var(--mui-palette-success-main)'
                                  : 'var(--mui-palette-primary-main)'
                          }}
                        >
                          <Typography variant='h6' fontWeight={700} color='inherit'>
                            {session.sessionNumber}
                          </Typography>
                        </Avatar>

                        <div className='flex flex-col gap-1'>
                          <div className='flex flex-wrap items-center gap-2'>
                            <Typography variant='caption' fontWeight={700} color='primary.main'>
                              PERTEMUAN {session.sessionNumber}
                            </Typography>
                            <Chip
                              size='small'
                              variant='tonal'
                              color={badge.color}
                              icon={<i className={badge.icon} />}
                              label={badge.label}
                            />
                            {isPresent && (
                              <Chip
                                size='small'
                                color='success'
                                variant='outlined'
                                icon={<i className='tabler-check' />}
                                label={
                                  session.userAttendance?.status === 'LATE'
                                    ? 'Hadir (Terlambat)'
                                    : 'Tercatat Hadir'
                                }
                              />
                            )}
                          </div>

                          <Typography variant='h5' fontWeight={700}>
                            {session.title}
                          </Typography>

                          <div className='flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-sm text-textSecondary'>
                            <span className='flex items-center gap-1.5'>
                              <i className='tabler-calendar-event text-base text-primary' />
                              {formatFullDate(session.sessionDate)}
                              {sessionTime ? ` • Pukul ${sessionTime}` : ''}
                            </span>

                            {session.location && (
                              <span className='flex items-center gap-1.5'>
                                <i className='tabler-map-pin text-base text-info' />
                                {session.location}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Aksi Cepat per Sesi */}
                      <div className='flex flex-wrap items-center gap-2'>
                        {isAttendanceOpen && !isPresent && (
                          <Button
                            component={Link}
                            href={`${learningBasePath}/attendance`}
                            size='small'
                            variant='contained'
                            color='success'
                            startIcon={<i className='tabler-qrcode' />}
                          >
                            Isi Absensi
                          </Button>
                        )}
                        <Button
                          component={Link}
                          href={learningBasePath}
                          size='small'
                          variant='tonal'
                          color='primary'
                          endIcon={<i className='tabler-arrow-right' />}
                        >
                          Buka Materi
                        </Button>
                      </div>
                    </div>

                    {session.description && (
                      <Typography variant='body2' color='text.secondary'>
                        {session.description}
                      </Typography>
                    )}

                    {/* Tabel / List Rundown Materi */}
                    {session.materials.length > 0 && (
                      <>
                        <Divider />
                        <div className='flex flex-col gap-2.5'>
                          <Typography variant='subtitle2' fontWeight={700}>
                            Susunan Acara & Materi ({session.materials.length} Agenda)
                          </Typography>

                          <div className='flex flex-col gap-2'>
                            {session.materials.map(mat => {
                              const isBreak = mat.type === 'BREAK'

                              return (
                                <Box
                                  key={mat.id}
                                  className='flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5'
                                  sx={{
                                    bgcolor: isBreak
                                      ? 'var(--mui-palette-action-hover)'
                                      : 'transparent'
                                  }}
                                >
                                  <div className='flex min-w-0 flex-1 flex-wrap items-center gap-3'>
                                    <Chip
                                      size='small'
                                      variant={isBreak ? 'tonal' : 'filled'}
                                      color={isBreak ? 'warning' : 'primary'}
                                      label={`${mat.startTime} – ${mat.endTime}`}
                                    />

                                    <div className='min-w-0 flex-1'>
                                      <Typography variant='body2' fontWeight={600}>
                                        {mat.title}
                                      </Typography>
                                      {mat.description && (
                                        <Typography
                                          variant='caption'
                                          color='text.secondary'
                                          className='block'
                                        >
                                          {mat.description}
                                        </Typography>
                                      )}
                                    </div>
                                  </div>

                                  <div className='flex items-center gap-3 text-xs text-textSecondary'>
                                    {!isBreak && mat.instructorName && (
                                      <span className='flex items-center gap-1 font-medium text-primary'>
                                        <i className='tabler-user text-sm' />
                                        {mat.instructorName}
                                      </span>
                                    )}
                                    {mat.durationMinutes > 0 && (
                                      <span>{mat.durationMinutes} menit</span>
                                    )}
                                  </div>
                                </Box>
                              )
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        ) : (
          <Alert severity='info'>
            Tidak ada sesi yang sesuai dengan filter atau kata kunci pencarian kamu.
          </Alert>
        )}
      </Grid>
    </Grid>
  )
}

export default ParticipantLearningScheduleView
