'use client'

// React Imports
import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react'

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
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Skeleton from '@mui/material/Skeleton'
import Snackbar from '@mui/material/Snackbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

// Core & Type Imports
import Swal from 'sweetalert2'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import type { ThemeColor } from '@core/types'
import type {
  TrainerSessionAttendanceRow,
  TrainerTrainingSessionItem,
  TrainerTrainingSessionsPayload
} from '@/services/trainer/training-sessions.service'
import { getInitials } from '@/utils/getInitials'

// Modals
import BlankAttendancePrintDialog from './BlankAttendancePrintDialog'
import OpenAttendanceModal, { type OpenAttendanceConfig } from './OpenAttendanceModal'
import SessionFormModal from './SessionFormModal'
import SessionQrModal from './SessionQrModal'

// Style Imports
import tableStyles from '@core/styles/table.module.css'

type Props = {
  trainingId: string
}

type SessionRuntimeMeta = {
  openedAt: string
  durationMinutes: number | null
  attendanceCode: string
}

const sessionStatusMap: Record<
  'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED',
  { label: string; color: ThemeColor }
> = {
  SCHEDULED: { label: 'Belum Dibuka', color: 'warning' },
  ONGOING: { label: 'Absensi Dibuka', color: 'success' },
  COMPLETED: { label: 'Selesai', color: 'secondary' },
  CANCELLED: { label: 'Dibatalkan', color: 'error' }
}

const attendanceStatusMap: Record<
  'UNRECORDED' | 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT',
  { label: string; color: ThemeColor; icon: string }
> = {
  UNRECORDED: { label: 'Belum Absen', color: 'secondary', icon: 'tabler-clock' },
  PRESENT: { label: 'Hadir', color: 'success', icon: 'tabler-check' },
  LATE: { label: 'Terlambat', color: 'warning', icon: 'tabler-clock-exclamation' },
  EXCUSED: { label: 'Izin', color: 'info', icon: 'tabler-file-text' },
  ABSENT: { label: 'Tidak Hadir', color: 'error', icon: 'tabler-x' }
}

const cleanSessionTitle = (sessionNumber: number, rawTitle: string) => {
  const trimmed = rawTitle.trim()
  const prefixRegex = new RegExp(`^sesi\\s*${sessionNumber}\\s*[:\\-—–]+\\s*`, 'i')

  return trimmed.replace(prefixRegex, '') || trimmed
}

const formatCompactDateTime = (iso?: string | null) => {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  }).format(d)
}

const formatDateTime = (iso?: string | null) => {
  if (!iso) return 'Belum tercatat'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Belum tercatat'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(d)
}

const formatCheckInTime = (iso?: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'

  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(d)
}

const formatDurationInfo = (durationMinutes: number | null | undefined) => {
  if (durationMinutes === null || durationMinutes === undefined) {
    return 'Selama sesi berlangsung'
  }
  if (durationMinutes >= 60 && durationMinutes % 60 === 0) {
    return `${durationMinutes / 60} Jam (${durationMinutes} mnt)`
  }

  return `${durationMinutes} Menit`
}

const TrainingSessionsView = ({ trainingId }: Props) => {
  const [payload, setPayload] = useState<TrainerTrainingSessionsPayload | null>(null)
  const [selectedSessionId, setSelectedSessionId] = useState<string>('')
  const [searchParticipant, setSearchParticipant] = useState<string>('')
  const [attendanceFilter, setAttendanceFilter] = useState<string>('')
  const [sessionMetaMap, setSessionMetaMap] = useState<Record<string, SessionRuntimeMeta>>({})

  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [updatingParticipantId, setUpdatingParticipantId] = useState<string | null>(null)

  const [rowMenuState, setRowMenuState] = useState<{
    anchorEl: HTMLElement | null
    row: TrainerSessionAttendanceRow | null
  }>({ anchorEl: null, row: null })

  const [formModalOpen, setFormModalOpen] = useState<boolean>(false)
  const [editingSession, setEditingSession] = useState<TrainerTrainingSessionItem | null>(null)
  const [sessionToOpenAttendance, setSessionToOpenAttendance] =
    useState<TrainerTrainingSessionItem | null>(null)
  const [qrModalOpen, setQrModalOpen] = useState<boolean>(false)
  const [blankPrintOpen, setBlankPrintOpen] = useState<boolean>(false)

  const [snackbar, setSnackbar] = useState<{
    open: boolean
    message: string
    severity: 'success' | 'error'
  }>({ open: false, message: '', severity: 'success' })

  const loadSessions = useCallback(async () => {
    if (!trainingId) return
    try {
      setLoading(true)
      setError(null)

      const res = await fetch(`/api/trainer/trainings/${trainingId}/sessions`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json()
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat daftar sesi pelatihan.')
      }

      const nextData: TrainerTrainingSessionsPayload = json.data
      setPayload(nextData)

      setSelectedSessionId(prev => {
        if (prev && nextData.sessions.some(s => s.id === prev)) return prev
        const ongoing = nextData.sessions.find(s => s.status === 'ONGOING')
        return ongoing?.id ?? nextData.sessions[0]?.id ?? ''
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat sesi.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  const activeSession = useMemo(() => {
    if (!payload?.sessions.length) return null
    return payload.sessions.find(s => s.id === selectedSessionId) ?? payload.sessions[0]
  }, [payload, selectedSessionId])

  const activeMeta = activeSession ? sessionMetaMap[activeSession.id] : undefined
  const isAttendanceOpen = activeSession?.status === 'ONGOING'

  const openedAtValue = activeSession?.attendanceOpenedAt ?? activeMeta?.openedAt ?? null
  const durationValue =
    activeSession?.attendanceDurationMin !== undefined &&
    activeSession?.attendanceDurationMin !== null
      ? activeSession.attendanceDurationMin
      : activeMeta?.durationMinutes
  const attendanceCodeValue = activeSession?.attendanceCode ?? activeMeta?.attendanceCode ?? ''

  const filteredAttendances = useMemo(() => {
    if (!activeSession) return []
    const q = searchParticipant.trim().toLowerCase()

    return activeSession.attendances.filter(row => {
      if (attendanceFilter && row.status !== attendanceFilter) return false
      if (!q) return true

      return [
        row.fullName,
        row.email ?? '',
        row.participantCode ?? '',
        row.institution ?? ''
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [activeSession, searchParticipant, attendanceFilter])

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
      const url = isEdit
        ? `/api/trainer/trainings/${trainingId}/sessions/${editingSession!.id}`
        : `/api/trainer/trainings/${trainingId}/sessions`

      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      })

      const json = await res.json()
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menyimpan sesi.')
      }

      setFormModalOpen(false)
      setEditingSession(null)
      setSnackbar({
        open: true,
        message: json.message || 'Sesi berhasil disimpan.',
        severity: 'success'
      })
      await loadSessions()
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Gagal menyimpan sesi.',
        severity: 'error'
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmOpenAttendance = async (config: OpenAttendanceConfig) => {
    if (!sessionToOpenAttendance) return
    try {
      setSubmitting(true)
      const res = await fetch(
        `/api/trainer/trainings/${trainingId}/sessions/${sessionToOpenAttendance.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'CHANGE_STATUS',
            status: 'ONGOING',
            attendanceConfig: config
          })
        }
      )

      const json = await res.json()
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal membuka sesi absensi.')
      }

      setSessionMetaMap(prev => ({
        ...prev,
        [sessionToOpenAttendance.id]: config
      }))
      setSelectedSessionId(sessionToOpenAttendance.id)
      setSessionToOpenAttendance(null)
      setQrModalOpen(true)
      setSnackbar({
        open: true,
        message: `Sesi absensi dibuka (Kode: ${config.attendanceCode}).`,
        severity: 'success'
      })
      await loadSessions()
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Gagal membuka sesi absensi.',
        severity: 'error'
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleCompleteSession = async (sessionId: string) => {
    try {
      setSubmitting(true)
      const res = await fetch(`/api/trainer/trainings/${trainingId}/sessions/${sessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CHANGE_STATUS', status: 'COMPLETED' })
      })

      const json = await res.json()
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menyelesaikan sesi.')
      }

      setSnackbar({ open: true, message: 'Sesi ditandai selesai.', severity: 'success' })
      await loadSessions()
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Gagal menyelesaikan sesi.',
        severity: 'error'
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleOpenRowMenu = (event: MouseEvent<HTMLElement>, row: TrainerSessionAttendanceRow) => {
    setRowMenuState({ anchorEl: event.currentTarget, row })
  }

  const handleCloseRowMenu = () => {
    setRowMenuState({ anchorEl: null, row: null })
  }

  const handleSelectAttendanceStatus = async (
    nextStatus: 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT'
  ) => {
    const targetRow = rowMenuState.row
    handleCloseRowMenu()
    if (!activeSession || !targetRow || !isAttendanceOpen) return

    try {
      setUpdatingParticipantId(targetRow.participantId)
      const res = await fetch(
        `/api/trainer/trainings/${trainingId}/sessions/${activeSession.id}/attendance`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            participantId: targetRow.participantId,
            status: nextStatus,
            method: 'MANUAL_TRAINER'
          })
        }
      )

      const json = await res.json()
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal mengubah kehadiran.')
      }

      await loadSessions()
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Gagal mengubah kehadiran.',
        severity: 'error'
      })
    } finally {
      setUpdatingParticipantId(null)
    }
  }

  const handleMarkAllPresent = async () => {
    if (!activeSession || !isAttendanceOpen) return

    const confirm = await Swal.fire({
      title: 'Tandai Semua Hadir?',
      text: `Seluruh ${activeSession.attendances.length} peserta pada Sesi ${activeSession.sessionNumber} akan ditandai HADIR secara manual.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, Tandai Hadir Semua',
      cancelButtonText: 'Batal'
    })

    if (!confirm.isConfirmed) return

    try {
      setSubmitting(true)
      const res = await fetch(
        `/api/trainer/trainings/${trainingId}/sessions/${activeSession.id}/attendance`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'MARK_ALL_PRESENT' })
        }
      )

      const json = await res.json()
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menandai semua hadir.')
      }

      setSnackbar({
        open: true,
        message: json.message || 'Seluruh peserta ditandai hadir.',
        severity: 'success'
      })
      await loadSessions()
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Gagal menandai semua hadir.',
        severity: 'error'
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleResetAllAttendance = async () => {
    if (!activeSession) return

    const confirm = await Swal.fire({
      title: 'Buka Absensi Ulang?',
      text: `Seluruh catatan kehadiran Sesi ${activeSession.sessionNumber} akan direset ke "Belum Absen" dan sistem membuat kode/QR baru agar peserta dapat absen kembali.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Reset & Buka Ulang',
      cancelButtonText: 'Batal'
    })

    if (!confirm.isConfirmed) return

    try {
      setSubmitting(true)
      const res = await fetch(
        `/api/trainer/trainings/${trainingId}/sessions/${activeSession.id}/attendance`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'RESET_ALL' })
        }
      )

      const json = await res.json()
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal mereset absensi sesi.')
      }

      if (json.data?.attendanceCode) {
        setSessionMetaMap(prev => ({
          ...prev,
          [activeSession.id]: {
            openedAt: json.data.attendanceOpenedAt || new Date().toISOString(),
            durationMinutes: json.data.attendanceDurationMin ?? 30,
            attendanceCode: json.data.attendanceCode
          }
        }))
      }

      setSnackbar({
        open: true,
        message: json.message || 'Absensi ulang berhasil dibuka.',
        severity: 'success'
      })
      await loadSessions()
      setQrModalOpen(true)
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Gagal mereset absensi sesi.',
        severity: 'error'
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleResetParticipantAttendance = async () => {
    const targetRow = rowMenuState.row
    handleCloseRowMenu()
    if (!activeSession || !targetRow) return

    try {
      setUpdatingParticipantId(targetRow.participantId)
      const res = await fetch(
        `/api/trainer/trainings/${trainingId}/sessions/${activeSession.id}/attendance`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'RESET_PARTICIPANT',
            participantId: targetRow.participantId
          })
        }
      )

      const json = await res.json()
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal mereset status peserta.')
      }

      setSnackbar({
        open: true,
        message: json.message || 'Status peserta direset ke Belum Absen.',
        severity: 'success'
      })
      await loadSessions()
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Gagal mereset status peserta.',
        severity: 'error'
      })
    } finally {
      setUpdatingParticipantId(null)
    }
  }

  if (loading) {
    return (
      <Grid container spacing={5}>
        <Grid size={{ xs: 12, lg: 3 }}>
          <Skeleton variant='rounded' height={420} />
        </Grid>
        <Grid size={{ xs: 12, lg: 9 }}>
          <Skeleton variant='rounded' height={420} />
        </Grid>
      </Grid>
    )
  }

  if (error || !payload) {
    return (
      <Alert
        severity='error'
        action={
          <Button color='inherit' size='small' onClick={loadSessions}>
            Muat Ulang
          </Button>
        }
      >
        {error || 'Gagal memuat data sesi.'}
      </Alert>
    )
  }

  const renderRecordedInfo = (row: TrainerSessionAttendanceRow) => {
    if (!row.attendanceId) {
      return (
        <Typography variant='caption' color='text.secondary'>
          Belum tercatat
        </Typography>
      )
    }

    return (
      <Typography variant='caption' color='text.secondary'>
        {row.methodLabel ||
          (row.recordedByName ? `Pelatih: ${row.recordedByName}` : 'Tercatat')}
      </Typography>
    )
  }

  const checkInUrl =
    typeof window !== 'undefined' && activeSession && attendanceCodeValue
      ? `${window.location.origin}/attendance/${activeSession.id}?code=${encodeURIComponent(attendanceCodeValue)}`
      : ''

  return (
    <>
      {submitting && <LinearProgress className='mb-4 rounded' />}

      <Grid container spacing={5}>
        {/* Kolom Kiri: Daftar Sesi Ramping */}
        <Grid size={{ xs: 12, lg: 3 }}>
          <Card sx={{ borderRadius: 3, boxShadow: 1 }}>
            <CardHeader
              sx={{ pb: 2 }}
              title={
                <Typography component='div' variant='subtitle1' fontWeight={700}>
                  Daftar Sesi
                </Typography>
              }
              subheader={`${payload.sessions.length} sesi • ${payload.training.code}`}
              action={
                <Tooltip title='Tambah Sesi'>
                  <IconButton
                    size='small'
                    color='primary'
                    sx={{
                      bgcolor: 'action.hover',
                      borderRadius: 2
                    }}
                    onClick={() => {
                      setEditingSession(null)
                      setFormModalOpen(true)
                    }}
                  >
                    <i className='tabler-plus text-[18px]' />
                  </IconButton>
                </Tooltip>
              }
            />
            <CardContent className='flex flex-col gap-2 pt-0'>
              {payload.sessions.length === 0 ? (
                <Typography variant='body2' color='text.secondary' className='py-4 text-center'>
                  Belum ada sesi.
                </Typography>
              ) : (
                payload.sessions.map(s => {
                  const st = sessionStatusMap[s.status]
                  const isSelected = activeSession?.id === s.id
                  const titleClean = cleanSessionTitle(s.sessionNumber, s.title)

                  return (
                    <Box
                      key={s.id}
                      onClick={() => setSelectedSessionId(s.id)}
                      className='px-3 py-2.5 rounded-xl border cursor-pointer transition-all'
                      sx={{
                        borderColor: isSelected ? 'primary.main' : 'divider',
                        bgcolor: isSelected ? 'primary.lightOpacity' : 'background.paper',
                        '&:hover': {
                          borderColor: isSelected ? 'primary.main' : 'action.active',
                          bgcolor: isSelected ? 'primary.lightOpacity' : 'action.hover'
                        }
                      }}
                    >
                      <div className='flex items-center justify-between gap-1.5'>
                        <div className='flex items-center gap-1.5 min-w-0'>
                          <Typography
                            variant='caption'
                            fontWeight={700}
                            color={isSelected ? 'primary.main' : 'text.secondary'}
                          >
                            #{s.sessionNumber}
                          </Typography>
                          <Chip
                            size='small'
                            variant='tonal'
                            color={st.color}
                            label={st.label}
                            sx={{ height: 18, fontSize: '0.65rem' }}
                          />
                        </div>

                        <Tooltip title='Edit Sesi'>
                          <IconButton
                            size='small'
                            sx={{ p: 0.35 }}
                            onClick={e => {
                              e.stopPropagation()
                              setEditingSession(s)
                              setFormModalOpen(true)
                            }}
                          >
                            <i className='tabler-edit text-[15px]' />
                          </IconButton>
                        </Tooltip>
                      </div>

                      <Typography
                        variant='body2'
                        fontWeight={isSelected ? 700 : 600}
                        className='mt-1 line-clamp-1'
                      >
                        {titleClean}
                      </Typography>

                      <Typography
                        variant='caption'
                        color='text.secondary'
                        display='block'
                        className='mt-0.5'
                      >
                        {formatCompactDateTime(s.sessionDate)}
                      </Typography>
                    </Box>
                  )
                })
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Kolom Kanan: Workspace Sesi & Absensi Lebih Luas */}
        <Grid size={{ xs: 12, lg: 9 }}>
          {activeSession ? (
            <Card sx={{ borderRadius: 3, boxShadow: 1 }}>
              <CardHeader
                sx={{ pb: 3 }}
                title={
                  <div className='flex flex-wrap items-center gap-2.5'>
                    <Typography component='div' variant='h6' fontWeight={700}>
                      Sesi {activeSession.sessionNumber}:{' '}
                      {cleanSessionTitle(activeSession.sessionNumber, activeSession.title)}
                    </Typography>
                    <Chip
                      size='small'
                      variant='tonal'
                      color={sessionStatusMap[activeSession.status].color}
                      label={sessionStatusMap[activeSession.status].label}
                    />
                  </div>
                }
                subheader={`${formatDateTime(activeSession.sessionDate)} • ${
                  activeSession.location || 'Lokasi belum diatur'
                }`}
                action={
                  <div className='flex flex-wrap items-center gap-2'>
                    {activeSession.status === 'SCHEDULED' && (
                      <Button
                        size='small'
                        variant='contained'
                        color='success'
                        startIcon={<i className='tabler-player-play' />}
                        onClick={() => setSessionToOpenAttendance(activeSession)}
                      >
                        Buka Absensi
                      </Button>
                    )}

                    {isAttendanceOpen && (
                      <>
                        <Button
                          size='small'
                          variant='tonal'
                          color='primary'
                          startIcon={<i className='tabler-qrcode' />}
                          onClick={() => setQrModalOpen(true)}
                        >
                          QR & Kode
                        </Button>
                        <Button
                          size='small'
                          variant='tonal'
                          color='warning'
                          startIcon={<i className='tabler-rotate-clockwise' />}
                          onClick={handleResetAllAttendance}
                        >
                          Absensi Ulang
                        </Button>
                        <Button
                          size='small'
                          variant='tonal'
                          color='secondary'
                          startIcon={<i className='tabler-check' />}
                          onClick={() => handleCompleteSession(activeSession.id)}
                        >
                          Selesaikan
                        </Button>
                      </>
                    )}

                    {(activeSession.status === 'COMPLETED') && (
                      <Button
                        size='small'
                        variant='tonal'
                        color='warning'
                        startIcon={<i className='tabler-rotate-clockwise' />}
                        onClick={handleResetAllAttendance}
                      >
                        Absensi Ulang
                      </Button>
                    )}

                    <Button
                      size='small'
                      variant='tonal'
                      color='info'
                      startIcon={<i className='tabler-printer' />}
                      onClick={() => setBlankPrintOpen(true)}
                    >
                      Cetak Daftar Hadir
                    </Button>

                    <Button
                      size='small'
                      variant='tonal'
                      color='primary'
                      startIcon={<i className='tabler-edit' />}
                      onClick={() => {
                        setEditingSession(activeSession)
                        setFormModalOpen(true)
                      }}
                    >
                      Edit
                    </Button>
                  </div>
                }
              />

              <CardContent className='flex flex-col gap-5 pt-0'>
                {!isAttendanceOpen ? (
                  <Alert
                    severity={activeSession.status === 'COMPLETED' ? 'info' : 'warning'}
                    sx={{ borderRadius: 2 }}
                    action={
                      activeSession.status === 'SCHEDULED' ? (
                        <Button
                          size='small'
                          color='success'
                          variant='contained'
                          onClick={() => setSessionToOpenAttendance(activeSession)}
                        >
                          Buka Sekarang
                        </Button>
                      ) : undefined
                    }
                  >
                    {activeSession.status === 'SCHEDULED'
                      ? 'Sesi absensi belum dibuka. Buka sesi absensi terlebih dahulu agar peserta dapat absen mandiri via QR/kode atau pelatih dapat mengabsenkan peserta.'
                      : activeSession.status === 'COMPLETED'
                        ? 'Sesi ini telah selesai dilaksanakan.'
                        : 'Sesi ini dibatalkan.'}
                  </Alert>
                ) : (
                  <>
                    {/* Info Waktu Buka, Durasi & Kode */}
                    <Box
                      className='px-4 py-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3'
                      sx={{
                        borderColor: 'success.light',
                        bgcolor: 'success.lighterOpacity'
                      }}
                    >
                      <div className='flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs'>
                        <div>
                          <span className='text-textSecondary'>Dibuka: </span>
                          <strong>{formatDateTime(openedAtValue)}</strong>
                        </div>
                        <div>
                          <span className='text-textSecondary'>Durasi: </span>
                          <strong>{formatDurationInfo(durationValue)}</strong>
                        </div>
                        <div className='flex items-center gap-1.5'>
                          <span className='text-textSecondary'>Kode: </span>
                          {attendanceCodeValue ? (
                            <Chip
                              size='small'
                              color='primary'
                              variant='tonal'
                              label={attendanceCodeValue}
                              sx={{ height: 22, fontWeight: 700 }}
                            />
                          ) : (
                            <strong>Belum tercatat</strong>
                          )}
                        </div>
                      </div>

                      <Button
                        size='small'
                        variant='contained'
                        color='primary'
                        startIcon={<i className='tabler-qrcode' />}
                        onClick={() => setQrModalOpen(true)}
                      >
                        Tampilkan QR
                      </Button>
                    </Box>

                    {/* Ringkasan Kehadiran */}
                    <div className='grid grid-cols-2 sm:grid-cols-5 gap-3'>
                      <Box
                        className='p-3.5 rounded-xl border'
                        sx={{ borderColor: 'divider', bgcolor: 'background.paper' }}
                      >
                        <Typography variant='caption' color='text.secondary'>
                          Belum Absen
                        </Typography>
                        <Typography
                          variant='h5'
                          fontWeight={700}
                          color='text.secondary'
                          className='mt-0.5'
                        >
                          {activeSession.counts.unrecorded}
                        </Typography>
                      </Box>
                      <Box
                        className='p-3.5 rounded-xl border'
                        sx={{ borderColor: 'divider', bgcolor: 'background.paper' }}
                      >
                        <Typography variant='caption' color='text.secondary'>
                          Hadir
                        </Typography>
                        <Typography
                          variant='h5'
                          fontWeight={700}
                          color='success.main'
                          className='mt-0.5'
                        >
                          {activeSession.counts.present}
                        </Typography>
                      </Box>
                      <Box
                        className='p-3.5 rounded-xl border'
                        sx={{ borderColor: 'divider', bgcolor: 'background.paper' }}
                      >
                        <Typography variant='caption' color='text.secondary'>
                          Terlambat
                        </Typography>
                        <Typography
                          variant='h5'
                          fontWeight={700}
                          color='warning.main'
                          className='mt-0.5'
                        >
                          {activeSession.counts.late}
                        </Typography>
                      </Box>
                      <Box
                        className='p-3.5 rounded-xl border'
                        sx={{ borderColor: 'divider', bgcolor: 'background.paper' }}
                      >
                        <Typography variant='caption' color='text.secondary'>
                          Izin
                        </Typography>
                        <Typography
                          variant='h5'
                          fontWeight={700}
                          color='info.main'
                          className='mt-0.5'
                        >
                          {activeSession.counts.excused}
                        </Typography>
                      </Box>
                      <Box
                        className='p-3.5 rounded-xl border'
                        sx={{ borderColor: 'divider', bgcolor: 'background.paper' }}
                      >
                        <Typography variant='caption' color='text.secondary'>
                          Tidak Hadir
                        </Typography>
                        <Typography
                          variant='h5'
                          fontWeight={700}
                          color='error.main'
                          className='mt-0.5'
                        >
                          {activeSession.counts.absent}
                        </Typography>
                      </Box>
                    </div>

                    {/* Filter & Aksi Massal */}
                    <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
                      <div className='flex flex-col sm:flex-row gap-2.5 flex-1'>
                        <CustomTextField
                          size='small'
                          placeholder='Cari nama, kode, instansi...'
                          value={searchParticipant}
                          onChange={e => setSearchParticipant(e.target.value)}
                          className='sm:is-[260px]'
                        />

                        <CustomTextField
                          select
                          size='small'
                          value={attendanceFilter}
                          onChange={e => setAttendanceFilter(e.target.value)}
                          slotProps={{ select: { displayEmpty: true } }}
                          className='sm:is-[180px]'
                        >
                          <MenuItem value=''>Semua Status</MenuItem>
                          <MenuItem value='UNRECORDED'>Belum Absen</MenuItem>
                          <MenuItem value='PRESENT'>Hadir</MenuItem>
                          <MenuItem value='LATE'>Terlambat</MenuItem>
                          <MenuItem value='EXCUSED'>Izin</MenuItem>
                          <MenuItem value='ABSENT'>Tidak Hadir</MenuItem>
                        </CustomTextField>
                      </div>

                      <Button
                        variant='tonal'
                        color='success'
                        size='small'
                        startIcon={<i className='tabler-checks' />}
                        onClick={handleMarkAllPresent}
                        disabled={activeSession.attendances.length === 0 || submitting}
                      >
                        Semua Hadir
                      </Button>
                    </div>

                    {/* Tabel Kehadiran Bernomor */}
                    <div
                      className='overflow-x-auto border rounded-xl'
                      style={{ borderColor: 'var(--mui-palette-divider)' }}
                    >
                      <table className={tableStyles.table}>
                        <thead>
                        <tr>
                          <th style={{ width: 52 }}>No</th>
                          <th>Peserta</th>
                          <th>Masuk</th>
                          <th>Dicatat Oleh / Metode</th>
                          <th>Status</th>
                          <th className='text-right'>Aksi</th>
                        </tr>
                        </thead>
                        <tbody>
                        {filteredAttendances.length === 0 ? (
                          <tr>
                            <td colSpan={6} className='text-center py-8'>
                              <Typography variant='body2' color='text.secondary'>
                                Tidak ada peserta yang sesuai dengan filter.
                              </Typography>
                            </td>
                          </tr>
                        ) : (
                          filteredAttendances.map((row, idx) => {
                            const attMeta = attendanceStatusMap[row.status]
                            const isBusy = updatingParticipantId === row.participantId

                            return (
                              <tr key={row.participantId}>
                                <td>
                                  <Typography
                                    variant='body2'
                                    fontWeight={600}
                                    color='text.secondary'
                                  >
                                    {idx + 1}
                                  </Typography>
                                </td>

                                <td>
                                  <div className='flex items-center gap-2.5'>
                                    <CustomAvatar
                                      src={row.avatarUrl ?? undefined}
                                      skin='light'
                                      color='primary'
                                      size={34}
                                    >
                                      {getInitials(row.fullName)}
                                    </CustomAvatar>
                                    <div className='min-w-0'>
                                      <Typography
                                        variant='body2'
                                        fontWeight={600}
                                        color='text.primary'
                                      >
                                        {row.fullName}
                                      </Typography>
                                      <Typography
                                        variant='caption'
                                        color='text.secondary'
                                        display='block'
                                      >
                                        {[row.participantCode, row.institution]
                                            .filter(Boolean)
                                            .join(' • ') ||
                                          row.email ||
                                          '-'}
                                      </Typography>
                                    </div>
                                  </div>
                                </td>

                                <td>
                                  <Typography variant='body2' color='text.secondary'>
                                    {formatCheckInTime(row.checkInAt)}
                                  </Typography>
                                </td>

                                <td>{renderRecordedInfo(row)}</td>

                                <td>
                                  <Chip
                                    size='small'
                                    variant='tonal'
                                    color={attMeta.color}
                                    label={attMeta.label}
                                  />
                                </td>

                                <td className='text-right'>
                                  <Button
                                    size='small'
                                    variant='tonal'
                                    color='secondary'
                                    disabled={isBusy}
                                    endIcon={<i className='tabler-chevron-down text-sm' />}
                                    onClick={e => handleOpenRowMenu(e, row)}
                                  >
                                    {isBusy ? 'Menyimpan...' : 'Atur Status'}
                                  </Button>
                                </td>
                              </tr>
                            )
                          })
                        )}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card sx={{ borderRadius: 3, boxShadow: 1 }}>
              <CardContent className='text-center py-12'>
                <Typography variant='body2' color='text.secondary'>
                  Pilih atau tambahkan sesi pertemuan terlebih dahulu.
                </Typography>
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>

      <Menu
        anchorEl={rowMenuState.anchorEl}
        open={Boolean(rowMenuState.anchorEl)}
        onClose={handleCloseRowMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {(['PRESENT', 'LATE', 'EXCUSED', 'ABSENT'] as const).map(stKey => {
          const item = attendanceStatusMap[stKey]
          const isCurrent = rowMenuState.row?.status === stKey

          return (
            <MenuItem
              key={stKey}
              selected={isCurrent}
              onClick={() => handleSelectAttendanceStatus(stKey)}
              sx={{ gap: 1.5, minWidth: 165 }}
            >
              <i className={`${item.icon} text-base`} />
              <Typography variant='body2' fontWeight={isCurrent ? 700 : 500}>
                {item.label}
              </Typography>
            </MenuItem>
          )
        })}

        {rowMenuState.row && rowMenuState.row.status !== 'UNRECORDED' && (
          <MenuItem
            onClick={handleResetParticipantAttendance}
            sx={{ gap: 1.5, minWidth: 180, borderTop: '1px solid', borderColor: 'divider' }}
          >
            <i className='tabler-rotate-clockwise text-base text-warning' />
            <Typography variant='body2' color='warning.main' fontWeight={600}>
              Reset (Belum Absen)
            </Typography>
          </MenuItem>
        )}
      </Menu>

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

      <OpenAttendanceModal
        open={Boolean(sessionToOpenAttendance)}
        session={sessionToOpenAttendance}
        submitting={submitting}
        onClose={() => setSessionToOpenAttendance(null)}
        onConfirm={handleConfirmOpenAttendance}
      />

      {activeSession && (
        <>
          <SessionQrModal
            open={qrModalOpen}
            onClose={() => setQrModalOpen(false)}
            sessionTitle={cleanSessionTitle(activeSession.sessionNumber, activeSession.title)}
            sessionNumber={activeSession.sessionNumber}
            attendanceCode={attendanceCodeValue}
            checkInUrl={checkInUrl}
            openedAtLabel={formatDateTime(openedAtValue)}
            durationLabel={formatDurationInfo(durationValue)}
          />
          <BlankAttendancePrintDialog
            open={blankPrintOpen}
            onClose={() => setBlankPrintOpen(false)}
            training={payload.training}
            session={activeSession}
          />
        </>
      )}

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

export default TrainingSessionsView
