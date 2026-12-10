'use client'

// React & Next Imports
import { useMemo, useState } from 'react'
import Link from 'next/link'

// MUI Imports
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Skeleton from '@mui/material/Skeleton'
import Snackbar from '@mui/material/Snackbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

// Core & Hook Imports
import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import type { ThemeColor } from '@core/types'
import { useTrainerTrainingSchedule } from '@/hooks/trainer/useTrainerTrainingSchedule'
import type { TrainerScheduleSessionItem } from '@/services/trainer/trainer-training-schedule.service'
import type { TrainerTrainingSessionItem } from '@/services/trainer/trainer-training-sessions.service'

// Modal Imports
import SessionFormModal from './SessionFormModal'

type Props = {
  trainingId: string
}

const sessionStatusMap: Record<
  'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED',
  { label: string; color: ThemeColor }
> = {
  SCHEDULED: { label: 'Terjadwal', color: 'primary' },
  ONGOING: { label: 'Sedang Berlangsung', color: 'success' },
  COMPLETED: { label: 'Selesai', color: 'secondary' },
  CANCELLED: { label: 'Dibatalkan', color: 'error' }
}

const formatSessionDateTime = (iso?: string | null) => {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(d)
}

const toEditableSession = (session: TrainerScheduleSessionItem): TrainerTrainingSessionItem => ({
  id: session.id,
  sessionNumber: session.sessionNumber,
  title: session.title,
  description: session.description,
  sessionDate: session.sessionDate,
  location: session.location,
  status: session.status,
  materialsCount: session.materials.length,
  counts: {
    present: 0,
    late: 0,
    excused: 0,
    absent: 0,
    total: 0
  },
  attendances: []
})

const TrainingScheduleView = ({ trainingId }: Props) => {
  const { data, loading, error, refetch } = useTrainerTrainingSchedule(trainingId)

  const [selectedSessionId, setSelectedSessionId] = useState<string>('ALL')
  const [agendaFilter, setAgendaFilter] = useState<'ALL' | 'TOPIC' | 'BREAK' | 'MINE'>('ALL')

  const [formModalOpen, setFormModalOpen] = useState<boolean>(false)
  const [editingSession, setEditingSession] = useState<TrainerTrainingSessionItem | null>(null)
  const [submitting, setSubmitting] = useState<boolean>(false)

  const [snackbar, setSnackbar] = useState<{
    open: boolean
    message: string
    severity: 'success' | 'error'
  }>({ open: false, message: '', severity: 'success' })

  const filteredSessions = useMemo(() => {
    if (!data) return []

    return data.sessions
      .filter(s => (selectedSessionId === 'ALL' ? true : s.id === selectedSessionId))
      .map(s => {
        const filteredMaterials = s.materials.filter(m => {
          if (agendaFilter === 'TOPIC') return m.type === 'TOPIC'
          if (agendaFilter === 'BREAK') return m.type === 'BREAK'
          if (agendaFilter === 'MINE') return m.type === 'TOPIC' && m.isAssignedToMe
          return true
        })

        return {
          ...s,
          filteredMaterials
        }
      })
      .filter(s => (agendaFilter === 'ALL' ? true : s.filteredMaterials.length > 0))
  }, [data, selectedSessionId, agendaFilter])

  const handleSaveSession = async (values: {
    title: string
    description: string
    sessionDate: string
    location: string
    status?: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
    notes: string
  }) => {
    try {
      setSubmitting(true)
      const isEdit = Boolean(editingSession)
      const endpoint = isEdit
        ? `/api/trainer/trainings/${trainingId}/sessions/${editingSession!.id}`
        : `/api/trainer/trainings/${trainingId}/sessions`

      const res = await fetch(endpoint, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      })

      const json = await res.json()

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menyimpan sesi pertemuan.')
      }

      setFormModalOpen(false)
      setEditingSession(null)
      setSnackbar({
        open: true,
        message: json.message || (isEdit ? 'Perubahan sesi disimpan.' : 'Sesi baru ditambahkan.'),
        severity: 'success'
      })
      await refetch()
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan sesi.',
        severity: 'error'
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <Grid container spacing={6}>
        {[1, 2, 3, 4].map(n => (
          <Grid key={n} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Skeleton variant='rounded' height={105} />
          </Grid>
        ))}
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={360} />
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
        {error || 'Gagal memuat jadwal dan materi pelatihan.'}
      </Alert>
    )
  }

  const { training, summary, sessions } = data

  const summaryCards: Array<{
    title: string
    value: string
    subtitle: string
    icon: string
    color: ThemeColor
  }> = [
    {
      title: 'Total Sesi Pertemuan',
      value: `${summary.totalSessions} Sesi`,
      subtitle: `${training.code}${training.batchLabel ? ` • ${training.batchLabel}` : ''}`,
      icon: 'tabler-calendar-event',
      color: 'primary'
    },
    {
      title: 'Total Topik Materi',
      value: `${summary.totalTopics} Materi`,
      subtitle: 'Agenda pembelajaran aktif',
      icon: 'tabler-book-2',
      color: 'info'
    },
    {
      title: 'Durasi Materi',
      value: `${Math.round((summary.totalDurationMinutes / 60) * 10) / 10} Jam`,
      subtitle: `${summary.totalDurationMinutes} menit total`,
      icon: 'tabler-clock-hour-4',
      color: 'success'
    },
    {
      title: 'Materi Diampu Anda',
      value: `${summary.myTopicsCount} Topik`,
      subtitle: 'Terhubung ke profil Anda',
      icon: 'tabler-user-star',
      color: 'warning'
    }
  ]

  return (
    <>
      {submitting && <LinearProgress className='mb-4 rounded' />}

      <Grid container spacing={6}>
        {/* Ringkasan Angka Jadwal */}
        {summaryCards.map((card, i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card className='bs-full' sx={{ borderRadius: 2.5 }}>
              <CardContent className='flex items-center justify-between gap-4'>
                <div className='flex flex-col gap-1'>
                  <Typography variant='body2' color='text.secondary'>
                    {card.title}
                  </Typography>
                  <Typography variant='h4' fontWeight={700}>
                    {card.value}
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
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

        {/* Filter Jadwal & Aksi Sesi */}
        <Grid size={{ xs: 12 }}>
          <Card sx={{ borderRadius: 2.5 }}>
            <CardHeader
              title='Jadwal & Susunan Materi Mengajar'
              subheader={`Kelas: ${training.title} — Rincian waktu, lokasi, dan materi tiap pertemuan.`}
              action={
                <div className='flex flex-wrap items-center gap-2'>
                  <Button
                    variant='tonal'
                    color='primary'
                    startIcon={<i className='tabler-plus' />}
                    onClick={() => {
                      setEditingSession(null)
                      setFormModalOpen(true)
                    }}
                  >
                    Tambah Sesi
                  </Button>

                  <Button
                    component={Link}
                    href={`/trainer/trainings/${training.id}/sessions`}
                    variant='contained'
                    startIcon={<i className='tabler-user-check' />}
                  >
                    Kelola Sesi & Absensi
                  </Button>
                </div>
              }
            />
            <CardContent>
              <Grid container spacing={4}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    select
                    fullWidth
                    value={selectedSessionId}
                    onChange={e => setSelectedSessionId(e.target.value)}
                    slotProps={{ select: { displayEmpty: true } }}
                  >
                    <MenuItem value='ALL'>Semua Sesi Pertemuan ({sessions.length})</MenuItem>
                    {sessions.map(s => (
                      <MenuItem key={s.id} value={s.id}>
                        Sesi {s.sessionNumber}: {s.title}
                      </MenuItem>
                    ))}
                  </CustomTextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    select
                    fullWidth
                    value={agendaFilter}
                    onChange={e =>
                      setAgendaFilter(e.target.value as 'ALL' | 'TOPIC' | 'BREAK' | 'MINE')
                    }
                    slotProps={{ select: { displayEmpty: true } }}
                  >
                    <MenuItem value='ALL'>Semua Agenda (Materi & Istirahat)</MenuItem>
                    <MenuItem value='TOPIC'>Hanya Materi Pembelajaran</MenuItem>
                    <MenuItem value='MINE'>Materi yang Anda Ampu</MenuItem>
                    <MenuItem value='BREAK'>Hanya Waktu Istirahat</MenuItem>
                  </CustomTextField>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Daftar Sesi & Timeline Materi */}
        <Grid size={{ xs: 12 }} className='flex flex-col gap-5'>
          {filteredSessions.length === 0 ? (
            <Card sx={{ borderRadius: 2.5 }}>
              <CardContent className='text-center py-10'>
                <Typography variant='body2' color='text.secondary'>
                  Tidak ada jadwal atau materi yang sesuai dengan filter yang dipilih.
                </Typography>
              </CardContent>
            </Card>
          ) : (
            filteredSessions.map(session => {
              const st = sessionStatusMap[session.status]

              return (
                <Card key={session.id} sx={{ borderRadius: 2.5 }}>
                  <CardHeader
                    avatar={
                      <CustomAvatar skin='light' color={st.color} size={42} variant='rounded'>
                        <Typography variant='subtitle1' fontWeight={700}>
                          {session.sessionNumber}
                        </Typography>
                      </CustomAvatar>
                    }
                    title={
                      <div className='flex flex-wrap items-center gap-2'>
                        <Typography variant='h6' fontWeight={600}>
                          {session.title}
                        </Typography>
                        <Chip size='small' variant='tonal' color={st.color} label={st.label} />
                      </div>
                    }
                    subheader={
                      <div className='flex flex-wrap items-center gap-4 mt-1'>
                        <span className='flex items-center gap-1 text-xs text-textSecondary'>
                          <i className='tabler-calendar text-sm' />
                          {formatSessionDateTime(session.sessionDate)}
                        </span>
                        <span className='flex items-center gap-1 text-xs text-textSecondary'>
                          <i className='tabler-map-pin text-sm' />
                          {session.location || 'Lokasi belum diatur'}
                        </span>
                        <span className='flex items-center gap-1 text-xs text-textSecondary'>
                          <i className='tabler-clock text-sm' />
                          {session.totalDurationMinutes} menit materi
                        </span>
                      </div>
                    }
                    action={
                      <div className='flex items-center gap-1.5'>
                        <Tooltip title='Edit Sesi (dengan catatan perubahan)'>
                          <IconButton
                            size='small'
                            onClick={() => {
                              setEditingSession(toEditableSession(session))
                              setFormModalOpen(true)
                            }}
                          >
                            <i className='tabler-edit text-[18px]' />
                          </IconButton>
                        </Tooltip>

                        <Button
                          component={Link}
                          href={`/trainer/trainings/${training.id}/sessions`}
                          size='small'
                          variant='tonal'
                          color={session.status === 'ONGOING' ? 'success' : 'primary'}
                          startIcon={<i className='tabler-user-check' />}
                        >
                          {session.status === 'ONGOING' ? 'Absensi Aktif' : 'Buka Sesi'}
                        </Button>
                      </div>
                    }
                  />

                  <CardContent className='pt-0'>
                    {session.description && (
                      <Typography variant='body2' color='text.secondary' className='mbe-4'>
                        {session.description}
                      </Typography>
                    )}

                    {session.filteredMaterials.length === 0 ? (
                      <Box
                        className='p-4 rounded-lg border text-center'
                        sx={{ borderColor: 'divider' }}
                      >
                        <Typography variant='body2' color='text.secondary'>
                          Belum ada rincian materi/agenda pada sesi ini.
                        </Typography>
                      </Box>
                    ) : (
                      <div className='flex flex-col gap-3'>
                        {session.filteredMaterials.map(mat => {
                          const isBreak = mat.type === 'BREAK'

                          return (
                            <Box
                              key={mat.id}
                              className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border'
                              sx={{
                                borderColor: mat.isAssignedToMe ? 'primary.main' : 'divider',
                                bgcolor: isBreak ? 'action.hover' : 'background.paper'
                              }}
                            >
                              <div className='flex items-start gap-3 min-w-0'>
                                <Chip
                                  size='small'
                                  variant='tonal'
                                  color={isBreak ? 'secondary' : 'info'}
                                  label={`${mat.startTime} - ${mat.endTime}`}
                                  sx={{ fontWeight: 600, mt: 0.25 }}
                                />

                                <div className='min-w-0'>
                                  <div className='flex flex-wrap items-center gap-2'>
                                    <Typography
                                      variant='body2'
                                      fontWeight={600}
                                      color='text.primary'
                                    >
                                      {mat.title}
                                    </Typography>
                                    <Chip
                                      size='small'
                                      variant='outlined'
                                      color={isBreak ? 'secondary' : 'primary'}
                                      label={isBreak ? 'Istirahat' : 'Materi'}
                                      sx={{ height: 20, fontSize: '0.6875rem' }}
                                    />
                                    {mat.isAssignedToMe && (
                                      <Chip
                                        size='small'
                                        variant='tonal'
                                        color='success'
                                        label='Diampu Anda'
                                        sx={{ height: 20, fontSize: '0.6875rem' }}
                                      />
                                    )}
                                  </div>

                                  {mat.description && (
                                    <Typography
                                      variant='caption'
                                      color='text.secondary'
                                      display='block'
                                      className='mt-0.5'
                                    >
                                      {mat.description}
                                    </Typography>
                                  )}

                                  {!isBreak && (
                                    <Typography
                                      variant='caption'
                                      color='text.secondary'
                                      display='block'
                                      className='mt-1'
                                    >
                                      Pemateri: {mat.instructorName || 'Tim Pengajar'} •{' '}
                                      {mat.durationMinutes} menit
                                    </Typography>
                                  )}
                                </div>
                              </div>
                            </Box>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })
          )}
        </Grid>
      </Grid>

      <SessionFormModal
        open={formModalOpen}
        editingSession={editingSession}
        submitting={submitting}
        onClose={() => {
          setFormModalOpen(false)
          setEditingSession(null)
        }}
        onSubmit={handleSaveSession}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3500}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  )
}

export default TrainingScheduleView
