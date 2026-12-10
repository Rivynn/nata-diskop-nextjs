'use client'

import { useEffect, useMemo, useState } from 'react'

import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TablePagination from '@mui/material/TablePagination'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import type {
  AttendanceMethodKey,
  AttendanceRecordItem,
  SessionAttendanceStatusKey as AttendanceStatusKey,
  SessionRecord,
  SessionStatusKey,
  TrainingDetailRecord
} from '@/services/training-detail.service'

type AttendanceTabProps = {
  data: TrainingDetailRecord
  busy?: boolean
  onSaveAttendanceCorrection?: (payload: {
    record: AttendanceRecordItem
    reason: string
  }) => Promise<void> | void
  onToggleExcuseVerification?: (payload: {
    record: AttendanceRecordItem
  }) => Promise<void> | void
  onSaveSessionSchedule?: (payload: {
    sessionId: string
    date: string
    startTime: string
    endTime: string
    location: string
    reason: string
  }) => Promise<void> | void
}

type AttendanceStatus = AttendanceStatusKey
type SessionStatus = SessionStatusKey
type ActorRole = 'Peserta' | 'Pelatih' | 'Admin'

type Actor = {
  name: string
  role: ActorRole
  avatar: string
}

type Attachment = {
  name: string
  url: string
  type: string
}

type AuditLog = {
  id: string
  actor: Actor
  action: string
  description: string
  timestamp: string
}

type TrainingSession = SessionRecord

type AttendanceRecord = AttendanceRecordItem

type SessionForm = {
  date: string
  startTime: string
  endTime: string
  location: string
}

const fallbackActor: Actor = {
  name: 'Admin Sistem',
  role: 'Admin',
  avatar: ''
}

const statusConfig: Record<
  AttendanceStatus,
  { label: string; color: 'success' | 'warning' | 'info' | 'error' }
> = {
  present: { label: 'Hadir', color: 'success' },
  late: { label: 'Terlambat', color: 'warning' },
  excused: { label: 'Izin', color: 'info' },
  absent: { label: 'Belum hadir', color: 'error' }
}

const sessionStatusConfig: Record<
  SessionStatus,
  { label: string; color: 'success' | 'warning' | 'info' | 'error' | 'default' }
> = {
  scheduled: { label: 'Terjadwal', color: 'info' },
  ongoing: { label: 'Berlangsung', color: 'success' },
  completed: { label: 'Selesai', color: 'default' },
  cancelled: { label: 'Dibatalkan', color: 'error' }
}

const methodLabels: Record<AttendanceMethodKey, string> = {
  self: 'Mandiri oleh peserta',
  'face-recognition': 'Face recognition',
  'qr-code': 'QR code',
  manual: 'Manual oleh pelatih'
}

const formatDate = (value: string) => {
  if (!value) return 'Tanggal belum ditentukan'

  const date = new Date(`${value.slice(0, 10)}T00:00:00`)

  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date)
}

const formatDateTime = (value: string | null) => {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date)
}

const AttendanceTab = ({
                         data,
                         busy = false,
                         onSaveAttendanceCorrection,
                         onToggleExcuseVerification,
                         onSaveSessionSchedule
                       }: AttendanceTabProps) => {
  const currentActor: Actor = useMemo(() => {
    const firstSpeaker = data.speakers?.[0]
    if (firstSpeaker?.name) {
      return {
        name: firstSpeaker.name,
        role: 'Admin',
        avatar: firstSpeaker.avatar ?? ''
      }
    }
    return fallbackActor
  }, [data.speakers])

  const [sessions, setSessions] = useState<TrainingSession[]>(
    data.sessions ?? []
  )
  const [records, setRecords] = useState<AttendanceRecord[]>(
    data.attendanceRecords ?? []
  )

  useEffect(() => {
    setSessions(data.sessions ?? [])
  }, [data.sessions])

  useEffect(() => {
    const nextRecords = data.attendanceRecords ?? []
    setRecords(nextRecords)
  }, [data.attendanceRecords])

  const [selectedSession, setSelectedSession] = useState<string>(
    data.sessions?.[0]?.id ?? ''
  )

  useEffect(() => {
    if (!sessions.length) {
      setSelectedSession('')
      return
    }
    if (!sessions.some(s => s.id === selectedSession)) {
      setSelectedSession(sessions[0].id)
    }
  }, [sessions, selectedSession])

  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(5)

  const [detailRecord, setDetailRecord] = useState<AttendanceRecord | null>(null)
  const [editRecord, setEditRecord] = useState<AttendanceRecord | null>(null)
  const [auditRecord, setAuditRecord] = useState<AttendanceRecord | null>(null)

  const [editStatus, setEditStatus] = useState<AttendanceStatus>('present')
  const [editMethod, setEditMethod] = useState<AttendanceMethodKey>('manual')
  const [editCheckIn, setEditCheckIn] = useState('')
  const [editExcuseReason, setEditExcuseReason] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [editReason, setEditReason] = useState('')
  const [editVerified, setEditVerified] = useState(false)
  const [editAttachment, setEditAttachment] = useState<Attachment | null>(null)
  const [removeAttachment, setRemoveAttachment] = useState(false)
  const [editError, setEditError] = useState('')

  const [sessionDialogOpen, setSessionDialogOpen] = useState(false)
  const [sessionForm, setSessionForm] = useState<SessionForm>({
    date: '',
    startTime: '',
    endTime: '',
    location: ''
  })
  const [sessionReason, setSessionReason] = useState('')
  const [sessionError, setSessionError] = useState('')
  const [scheduleLogs, setScheduleLogs] = useState<
    { id: string; actor: Actor; description: string; timestamp: string }[]
  >([])

  const activeSession = sessions.find(session => session.id === selectedSession)

  const sessionRecords = useMemo(
    () => records.filter(record => record.sessionId === selectedSession),
    [records, selectedSession]
  )

  const filteredRecords = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return sessionRecords.filter(record => {
      const matchesSearch =
        !keyword ||
        record.name.toLowerCase().includes(keyword) ||
        record.email.toLowerCase().includes(keyword) ||
        record.institution.toLowerCase().includes(keyword) ||
        record.participantId.toLowerCase().includes(keyword) ||
        record.recordedBy.name.toLowerCase().includes(keyword)

      return (
        matchesSearch && (statusFilter === 'all' || record.status === statusFilter)
      )
    })
  }, [sessionRecords, search, statusFilter])

  const stats = useMemo(
    () => ({
      total: sessionRecords.length,
      present: sessionRecords.filter(record => record.status === 'present').length,
      late: sessionRecords.filter(record => record.status === 'late').length,
      excused: sessionRecords.filter(record => record.status === 'excused').length,
      absent: sessionRecords.filter(record => record.status === 'absent').length
    }),
    [sessionRecords]
  )

  const attendanceRate = stats.total
    ? Math.round(((stats.present + stats.late) / stats.total) * 100)
    : 0

  const pageRecords = filteredRecords.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  )

  const sortedSessions = useMemo(
    () =>
      [...sessions].sort((a, b) =>
        `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`)
      ),
    [sessions]
  )

  const openEditRecord = (record: AttendanceRecord) => {
    setEditRecord(record)
    setEditStatus(record.status)
    setEditMethod('manual')
    setEditCheckIn(record.checkIn ? `${record.checkIn}` : '')
    setEditExcuseReason(record.excuseReason)
    setEditNotes(record.notes)
    setEditReason('')
    setEditVerified(record.excuseVerified)
    setEditAttachment(record.attachment)
    setRemoveAttachment(false)
    setEditError('')
  }

  const saveRecordCorrection = async () => {
    if (!editRecord) return

    if (!editReason.trim()) {
      setEditError('Alasan koreksi wajib diisi.')
      return
    }

    if (editStatus === 'excused' && !editExcuseReason.trim()) {
      setEditError('Alasan izin wajib diisi.')
      return
    }

    if (
      (editStatus === 'present' || editStatus === 'late') &&
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(editCheckIn)
    ) {
      setEditError('Masukkan jam check-in yang valid.')
      return
    }

    const now = new Date().toISOString()
    const verified = editStatus === 'excused' && editVerified

    const audit: AuditLog = {
      id: `LOG-${Date.now()}`,
      actor: currentActor,
      action: 'Koreksi absensi',
      description:
        `Status ${statusConfig[editRecord.status].label} → ${statusConfig[editStatus].label}. ` +
        `Metode: ${methodLabels[editMethod]}. Alasan: ${editReason.trim()}`,
      timestamp: now
    }

    const updated: AttendanceRecord = {
      ...editRecord,
      status: editStatus,
      method: editMethod,
      checkIn:
        editStatus === 'present' || editStatus === 'late' ? editCheckIn : null,
      recordedBy: currentActor,
      recordedAt: now,
      excuseReason: editStatus === 'excused' ? editExcuseReason.trim() : '',
      attachment:
        editStatus !== 'excused' || removeAttachment ? null : editAttachment,
      excuseVerified: verified,
      excuseVerifiedBy: verified ? currentActor : null,
      excuseVerifiedAt: verified ? now : null,
      notes: editNotes.trim(),
      auditLogs: [...editRecord.auditLogs, audit]
    }

    try {
      await onSaveAttendanceCorrection?.({
        record: updated,
        reason: editReason.trim()
      })

      setRecords(current =>
        current.map(record => (record.id === updated.id ? updated : record))
      )
      setEditRecord(null)
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Gagal menyimpan koreksi absensi.'
      )
    }
  }

  const openSessionEditor = () => {
    if (!activeSession) return

    setSessionForm({
      date: activeSession.date?.slice(0, 10) || '',
      startTime: activeSession.startTime,
      endTime: activeSession.endTime,
      location: activeSession.location
    })
    setSessionReason('')
    setSessionError('')
    setSessionDialogOpen(true)
  }

  const saveSession = async () => {
    if (!activeSession) return

    if (!sessionForm.date || !sessionForm.startTime || !sessionForm.endTime) {
      setSessionError('Tanggal dan waktu sesi wajib diisi.')
      return
    }

    if (sessionForm.endTime <= sessionForm.startTime) {
      setSessionError('Jam selesai harus setelah jam mulai.')
      return
    }

    if (!sessionReason.trim()) {
      setSessionError('Alasan perubahan jadwal wajib diisi.')
      return
    }

    const now = new Date().toISOString()
    const previous = activeSession

    try {
      await onSaveSessionSchedule?.({
        sessionId: previous.id,
        date: sessionForm.date,
        startTime: sessionForm.startTime,
        endTime: sessionForm.endTime,
        location: sessionForm.location.trim(),
        reason: sessionReason.trim()
      })

      setSessions(current =>
        current.map(session =>
          session.id === previous.id
            ? {
              ...session,
              date: sessionForm.date,
              startTime: sessionForm.startTime,
              endTime: sessionForm.endTime,
              location: sessionForm.location.trim()
            }
            : session
        )
      )

      setScheduleLogs(current => [
        ...current,
        {
          id: `SCHLOG-${Date.now()}`,
          actor: currentActor,
          description:
            `${previous.title}: ${formatDate(previous.date)} ${previous.startTime}–${previous.endTime} ` +
            `menjadi ${formatDate(sessionForm.date)} ${sessionForm.startTime}–${sessionForm.endTime}. ` +
            `Alasan: ${sessionReason.trim()}`,
          timestamp: now
        }
      ])

      setSessionDialogOpen(false)
    } catch (err) {
      setSessionError(
        err instanceof Error ? err.message : 'Gagal menyimpan perubahan jadwal.'
      )
    }
  }

  const toggleVerification = async (record: AttendanceRecord) => {
    if (record.status !== 'excused') return

    const now = new Date().toISOString()
    const verified = !record.excuseVerified

    const updated: AttendanceRecord = {
      ...record,
      excuseVerified: verified,
      excuseVerifiedBy: verified ? currentActor : null,
      excuseVerifiedAt: verified ? now : null,
      recordedBy: currentActor,
      recordedAt: now,
      auditLogs: [
        ...record.auditLogs,
        {
          id: `LOG-${Date.now()}`,
          actor: currentActor,
          action: verified ? 'Verifikasi izin' : 'Pembatalan verifikasi izin',
          description: verified
            ? 'Admin menyetujui keterangan izin.'
            : 'Admin membatalkan verifikasi izin.',
          timestamp: now
        }
      ]
    }

    try {
      await onToggleExcuseVerification?.({ record: updated })

      setRecords(current =>
        current.map(item => (item.id === updated.id ? updated : item))
      )
      setDetailRecord(updated)
    } catch {
      // Biarkan state tidak berubah jika gagal
    }
  }

  const handleAttachment = (file: File | null) => {
    if (!file) return

    setEditAttachment({
      name: file.name,
      url: URL.createObjectURL(file),
      type: file.type || 'application/octet-stream'
    })
    setRemoveAttachment(false)
  }

  const exportCsv = () => {
    const headers = [
      'ID Peserta',
      'Nama',
      'Email',
      'Instansi',
      'Sesi',
      'Tanggal Jadwal',
      'Jam Mulai',
      'Jam Selesai',
      'Jam Check-in',
      'Status',
      'Metode',
      'Dicatat Oleh',
      'Peran Pencatat',
      'Waktu Pencatatan',
      'Alasan Izin',
      'Verifikasi Izin',
      'Lampiran',
      'Catatan'
    ]

    const escapeCsv = (value: string | null | undefined) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const rows = filteredRecords.map(record => {
      const session = sessions.find(item => item.id === record.sessionId)

      return [
        record.participantId,
        record.name,
        record.email,
        record.institution,
        session?.title ?? '-',
        session?.date ?? '-',
        session?.startTime ?? '-',
        session?.endTime ?? '-',
        record.checkIn ?? '-',
        statusConfig[record.status].label,
        methodLabels[record.method],
        record.recordedBy.name,
        record.recordedBy.role,
        formatDateTime(record.recordedAt),
        record.excuseReason,
        record.status === 'excused'
          ? record.excuseVerified
            ? 'Terverifikasi'
            : 'Belum diverifikasi'
          : '',
        record.attachment?.name ?? '',
        record.notes
      ]
    })

    const csv = [headers, ...rows]
      .map(row => row.map(escapeCsv).join(','))
      .join('\r\n')

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;'
    })

    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')

    anchor.href = url
    anchor.download = `absensi-${data.slug || data.id}-${selectedSession || 'all'}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const sessionStatus = activeSession
    ? sessionStatusConfig[activeSession.status]
    : null

  return (
    <Box className='flex flex-col gap-5'>
      {/* HEADER */}

      <Box className='flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
        <Box className='min-w-0'>
          <Box className='mb-1 flex items-center gap-2'>
            <i className='tabler-calendar-check text-lg text-primary' />
            <Typography variant='caption' color='text.secondary'>
              MANAJEMEN PELATIHAN
            </Typography>
          </Box>

          <Typography variant='h5' className='font-semibold'>
            Absensi Peserta
          </Typography>

          <Typography variant='body2' color='text.secondary' className='mt-1'>
            Kelola dan koreksi kehadiran peserta
            {data.title ? ` pada ${data.title}` : ''}.
          </Typography>
        </Box>

        <Button
          variant='outlined'
          startIcon={<i className='tabler-download' />}
          onClick={exportCsv}
          disabled={busy || !activeSession || filteredRecords.length === 0}
        >
          Ekspor CSV
        </Button>
      </Box>

      {/* SESSION SELECTOR */}

      <Card>
        <CardContent className='flex flex-col gap-4 p-4 sm:p-5'>
          <Box className='flex flex-wrap items-center justify-between gap-3'>
            <Box>
              <Typography variant='h6' className='font-semibold'>
                Jadwal Pelatihan
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Pilih sesi untuk menampilkan rekap absensinya.
              </Typography>
            </Box>

            <Chip
              size='small'
              variant='tonal'
              color='primary'
              icon={<i className='tabler-calendar-event' />}
              label={`${sessions.length} jadwal`}
            />
          </Box>

          <TextField
            select
            fullWidth
            label='Pilih jadwal'
            value={activeSession ? selectedSession : ''}
            disabled={sessions.length === 0}
            onChange={event => {
              setSelectedSession(event.target.value)
              setPage(0)
              setSearch('')
              setStatusFilter('all')
            }}
          >
            {sortedSessions.map(session => (
              <MenuItem key={session.id} value={session.id}>
                {formatDate(session.date)} · {session.startTime} · {session.title}
                {session.status === 'cancelled' ? ' (Dibatalkan)' : ''}
              </MenuItem>
            ))}
          </TextField>

          {activeSession ? (
            <Box className='rounded-xl border border-divider p-4'>
              <Box className='flex flex-col gap-4 sm:flex-row sm:items-start'>
                <Avatar
                  variant='rounded'
                  className='bs-12 is-12 bg-primaryLight text-primary'
                >
                  <i className='tabler-calendar-time text-2xl' />
                </Avatar>

                <Box className='min-w-0 flex-1'>
                  <Box className='flex flex-wrap items-center gap-2'>
                    <Typography variant='subtitle1' className='font-semibold'>
                      {activeSession.title}
                    </Typography>

                    {sessionStatus && (
                      <Chip
                        size='small'
                        variant='tonal'
                        color={sessionStatus.color}
                        label={sessionStatus.label}
                      />
                    )}
                  </Box>

                  <Box className='mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3'>
                    <SessionInfo
                      icon='tabler-calendar'
                      label='Tanggal'
                      value={formatDate(activeSession.date)}
                    />
                    <SessionInfo
                      icon='tabler-clock'
                      label='Waktu'
                      value={`${activeSession.startTime}–${activeSession.endTime}`}
                    />
                    <SessionInfo
                      icon='tabler-map-pin'
                      label='Lokasi'
                      value={activeSession.location || 'Belum ditentukan'}
                    />
                  </Box>
                </Box>

                <Tooltip title='Koreksi jadwal'>
                  <IconButton
                    aria-label='Koreksi jadwal'
                    disabled={busy}
                    onClick={openSessionEditor}
                  >
                    <i className='tabler-calendar-edit text-lg' />
                  </IconButton>
                </Tooltip>
              </Box>

              {activeSession.status === 'cancelled' && (
                <Box className='mt-4 rounded-lg border border-error/30 bg-error/5 p-3'>
                  <Typography variant='body2' color='error'>
                    Jadwal ini dibatalkan. Riwayat absensi tetap tersedia.
                  </Typography>
                </Box>
              )}
            </Box>
          ) : (
            <Box className='rounded-xl border border-dashed border-divider p-6 text-center'>
              <Typography variant='body2' color='text.secondary'>
                Belum ada sesi jadwal pelatihan yang tersedia.
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {activeSession && (
        <>
          {/* STATISTICS */}

          <Box className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
            {[
              {
                label: 'Hadir',
                value: stats.present,
                icon: 'tabler-user-check',
                color: 'success'
              },
              {
                label: 'Terlambat',
                value: stats.late,
                icon: 'tabler-clock-exclamation',
                color: 'warning'
              },
              {
                label: 'Izin',
                value: stats.excused,
                icon: 'tabler-clipboard-check',
                color: 'info'
              },
              {
                label: 'Belum hadir',
                value: stats.absent,
                icon: 'tabler-user-x',
                color: 'error'
              }
            ].map(stat => (
              <Card key={stat.label}>
                <CardContent className='flex items-center justify-between gap-3 p-5'>
                  <Box>
                    <Typography variant='body2' color='text.secondary'>
                      {stat.label}
                    </Typography>
                    <Typography variant='h4' className='mt-2 font-semibold'>
                      {stat.value}
                    </Typography>
                  </Box>

                  <Avatar
                    variant='rounded'
                    className={`bs-11 is-11 bg-${stat.color}Light text-${stat.color}`}
                  >
                    <i className={`${stat.icon} text-2xl`} />
                  </Avatar>
                </CardContent>
              </Card>
            ))}
          </Box>

          {/* ATTENDANCE RATE */}

          <Card>
            <CardContent className='flex flex-col gap-3 p-5'>
              <Box className='flex flex-wrap items-center justify-between gap-3'>
                <Box>
                  <Typography variant='h6' className='font-semibold'>
                    Tingkat Kehadiran
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Persentase peserta yang hadir atau terlambat.
                  </Typography>
                </Box>

                <Typography variant='h4' className='font-semibold'>
                  {attendanceRate}%
                </Typography>
              </Box>

              <LinearProgress
                variant='determinate'
                value={attendanceRate}
                className='h-2 rounded-full'
                color={attendanceRate >= 80 ? 'success' : 'primary'}
              />

              <Typography variant='caption' color='text.secondary'>
                {stats.present + stats.late} dari {stats.total} peserta tercatat
                hadir.
              </Typography>
            </CardContent>
          </Card>

          {/* COMPACT ADMIN ATTENDANCE TABLE */}

          <Card>
            <CardContent className='flex flex-col gap-4 p-4 sm:p-5'>
              <Box>
                <Typography variant='h6' className='font-semibold'>
                  Rekap Kehadiran
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  Identitas, status, metode, pencatat, dan keterangan dalam satu
                  tampilan.
                </Typography>
              </Box>

              <Box className='flex flex-col gap-3 md:flex-row'>
                <TextField
                  fullWidth
                  size='small'
                  placeholder='Cari nama, email, ID, atau pencatat...'
                  value={search}
                  onChange={event => {
                    setSearch(event.target.value)
                    setPage(0)
                  }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position='start'>
                          <i className='tabler-search text-xl' />
                        </InputAdornment>
                      ),
                      endAdornment: search ? (
                        <InputAdornment position='end'>
                          <IconButton
                            size='small'
                            aria-label='Hapus pencarian'
                            onClick={() => setSearch('')}
                          >
                            <i className='tabler-x' />
                          </IconButton>
                        </InputAdornment>
                      ) : undefined
                    }
                  }}
                />

                <TextField
                  select
                  size='small'
                  value={statusFilter}
                  onChange={event => {
                    setStatusFilter(event.target.value)
                    setPage(0)
                  }}
                  className='min-w-[180px]'
                  label='Status kehadiran'
                >
                  <MenuItem value='all'>Semua status</MenuItem>
                  <MenuItem value='present'>Hadir</MenuItem>
                  <MenuItem value='late'>Terlambat</MenuItem>
                  <MenuItem value='excused'>Izin</MenuItem>
                  <MenuItem value='absent'>Belum hadir</MenuItem>
                </TextField>
              </Box>

              <Divider />

              <TableContainer>
                <Table sx={{ minWidth: 1050 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Peserta</TableCell>
                      <TableCell>Kehadiran</TableCell>
                      <TableCell>Pencatatan</TableCell>
                      <TableCell>Keterangan</TableCell>
                      <TableCell align='right'>Aksi</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {pageRecords.map(record => {
                      const status = statusConfig[record.status]

                      return (
                        <TableRow key={record.id} hover>
                          <TableCell>
                            <Box className='flex items-center gap-3'>
                              <Avatar
                                src={record.avatar || undefined}
                                alt={record.name}
                                className='bs-10 is-10'
                              >
                                {record.name.charAt(0)}
                              </Avatar>

                              <Box className='min-w-0'>
                                <Typography
                                  variant='body2'
                                  className='font-medium'
                                >
                                  {record.name}
                                </Typography>
                                <Typography
                                  variant='caption'
                                  color='text.secondary'
                                  className='block'
                                >
                                  {record.participantId} · {record.institution}
                                </Typography>
                                <Typography
                                  variant='caption'
                                  color='text.secondary'
                                  className='block'
                                >
                                  {record.email}
                                </Typography>
                              </Box>
                            </Box>
                          </TableCell>

                          <TableCell>
                            <Box className='flex flex-col items-start gap-1.5'>
                              <Chip
                                label={status.label}
                                color={status.color}
                                size='small'
                                variant='tonal'
                              />
                              <Typography
                                variant='body2'
                                className='font-medium'
                              >
                                <i className='tabler-clock mr-1 align-middle text-base text-textSecondary' />
                                {record.checkIn ?? 'Belum check-in'}
                              </Typography>
                            </Box>
                          </TableCell>

                          <TableCell>
                            <Box className='flex min-w-[190px] flex-col gap-1'>
                              <Typography
                                variant='body2'
                                className='font-medium'
                              >
                                <i
                                  className={`${
                                    record.method === 'face-recognition'
                                      ? 'tabler-scan'
                                      : record.method === 'qr-code'
                                        ? 'tabler-qrcode'
                                        : record.method === 'self'
                                          ? 'tabler-user-check'
                                          : 'tabler-user-cog'
                                  } mr-1 align-middle text-base text-primary`}
                                />
                                {methodLabels[record.method]}
                              </Typography>

                              <Box className='flex items-center gap-2'>
                                <Avatar
                                  src={record.recordedBy.avatar || undefined}
                                  sx={{ width: 22, height: 22 }}
                                >
                                  {record.recordedBy.name.charAt(0)}
                                </Avatar>
                                <Typography
                                  variant='caption'
                                  color='text.secondary'
                                >
                                  {record.recordedBy.name} ·{' '}
                                  {record.recordedBy.role}
                                </Typography>
                              </Box>

                              <Typography
                                variant='caption'
                                color='text.secondary'
                              >
                                <i className='tabler-clock-hour-4 mr-1 align-middle' />
                                Dicatat {formatDateTime(record.recordedAt)}
                              </Typography>
                            </Box>
                          </TableCell>

                          <TableCell>
                            {record.status === 'excused' ? (
                              <Box className='flex min-w-[160px] flex-col items-start gap-1'>
                                <Typography variant='body2'>
                                  {record.excuseReason || 'Alasan belum diisi'}
                                </Typography>

                                {record.attachment ? (
                                  <Tooltip title={record.attachment.name}>
                                    <Chip
                                      size='small'
                                      variant='outlined'
                                      icon={<i className='tabler-paperclip' />}
                                      label='Ada lampiran'
                                    />
                                  </Tooltip>
                                ) : (
                                  <Typography
                                    variant='caption'
                                    color='text.secondary'
                                  >
                                    Tanpa lampiran
                                  </Typography>
                                )}

                                <Chip
                                  size='small'
                                  variant='tonal'
                                  color={
                                    record.excuseVerified ? 'success' : 'warning'
                                  }
                                  label={
                                    record.excuseVerified
                                      ? 'Terverifikasi'
                                      : 'Belum diverifikasi'
                                  }
                                />
                              </Box>
                            ) : (
                              <Typography variant='body2' color='text.secondary'>
                                {record.notes || '—'}
                              </Typography>
                            )}
                          </TableCell>

                          <TableCell align='right'>
                            <Box className='flex justify-end gap-1'>
                              <Tooltip title='Detail absensi'>
                                <IconButton
                                  size='small'
                                  onClick={() => setDetailRecord(record)}
                                >
                                  <i className='tabler-eye text-lg' />
                                </IconButton>
                              </Tooltip>

                              <Tooltip title='Koreksi absensi'>
                                <IconButton
                                  size='small'
                                  color='primary'
                                  disabled={
                                    busy || activeSession.status === 'cancelled'
                                  }
                                  onClick={() => openEditRecord(record)}
                                >
                                  <i className='tabler-edit text-lg' />
                                </IconButton>
                              </Tooltip>

                              <Tooltip title='Riwayat perubahan'>
                                <IconButton
                                  size='small'
                                  onClick={() => setAuditRecord(record)}
                                >
                                  <i className='tabler-history text-lg' />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </TableCell>
                        </TableRow>
                      )
                    })}

                    {pageRecords.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5}>
                          <Box className='flex flex-col items-center gap-2 py-10 text-center'>
                            <i className='tabler-user-search text-4xl text-textSecondary' />
                            <Typography variant='body1' className='font-medium'>
                              Data absensi tidak ditemukan
                            </Typography>
                            <Typography variant='body2' color='text.secondary'>
                              Coba ubah kata kunci atau filter status.
                            </Typography>
                          </Box>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component='div'
                count={filteredRecords.length}
                page={page}
                onPageChange={(_, nextPage) => setPage(nextPage)}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={event => {
                  setRowsPerPage(Number(event.target.value))
                  setPage(0)
                }}
                rowsPerPageOptions={[5, 10, 25]}
                labelRowsPerPage='Baris per halaman'
                labelDisplayedRows={({ from, to, count }) =>
                  `${from}–${to} dari ${count}`
                }
              />
            </CardContent>
          </Card>
        </>
      )}

      {/* SESSION CORRECTION DIALOG */}

      <Dialog
        open={sessionDialogOpen}
        onClose={() => setSessionDialogOpen(false)}
        fullWidth
        maxWidth='sm'
      >
        <DialogTitle className='flex items-start gap-3 pb-3'>
          <Avatar
            variant='rounded'
            className='bs-11 is-11 bg-primaryLight text-primary'
          >
            <i className='tabler-calendar-edit text-xl' />
          </Avatar>

          <Box className='min-w-0 flex-1'>
            <Typography variant='h6' className='font-semibold'>
              Koreksi Jadwal
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Ubah waktu atau lokasi sesi yang dipilih.
            </Typography>
          </Box>

          <IconButton
            size='small'
            aria-label='Tutup dialog'
            onClick={() => setSessionDialogOpen(false)}
          >
            <i className='tabler-x text-xl' />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent>
          <Box className='flex flex-col gap-4 pt-4'>
            <TextField
              label='Tanggal'
              type='date'
              value={sessionForm.date}
              onChange={event =>
                setSessionForm(current => ({
                  ...current,
                  date: event.target.value
                }))
              }
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
              required
            />

            <Box className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <TextField
                label='Jam mulai'
                type='time'
                value={sessionForm.startTime}
                onChange={event =>
                  setSessionForm(current => ({
                    ...current,
                    startTime: event.target.value
                  }))
                }
                slotProps={{ inputLabel: { shrink: true } }}
                fullWidth
                required
              />

              <TextField
                label='Jam selesai'
                type='time'
                value={sessionForm.endTime}
                onChange={event =>
                  setSessionForm(current => ({
                    ...current,
                    endTime: event.target.value
                  }))
                }
                slotProps={{ inputLabel: { shrink: true } }}
                fullWidth
                required
              />
            </Box>

            <TextField
              label='Lokasi'
              value={sessionForm.location}
              onChange={event =>
                setSessionForm(current => ({
                  ...current,
                  location: event.target.value
                }))
              }
              fullWidth
            />

            <TextField
              label='Alasan perubahan'
              value={sessionReason}
              onChange={event => {
                setSessionReason(event.target.value)
                setSessionError('')
              }}
              multiline
              minRows={2}
              required
              error={Boolean(sessionError)}
              helperText={sessionError || 'Wajib diisi untuk riwayat perubahan.'}
            />

            <Box className='rounded-lg border border-info/30 bg-info/5 p-3'>
              <Typography variant='body2' color='info.main'>
                ID sesi tidak berubah. Semua catatan absensi tetap terhubung ke sesi
                ini.
              </Typography>
            </Box>
          </Box>
        </DialogContent>

        <Divider />

        <DialogActions className='flex flex-col-reverse gap-2 px-6 py-4 sm:flex-row'>
          <Button
            onClick={() => setSessionDialogOpen(false)}
            color='secondary'
            variant='outlined'
            startIcon={<i className='tabler-x' />}
          >
            Batal
          </Button>

          <Button
            variant='contained'
            disabled={busy}
            onClick={saveSession}
            startIcon={<i className='tabler-device-floppy' />}
          >
            Simpan perubahan
          </Button>
        </DialogActions>
      </Dialog>

      {/* ATTENDANCE DETAIL DIALOG */}

      <Dialog
        open={Boolean(detailRecord)}
        onClose={() => setDetailRecord(null)}
        fullWidth
        maxWidth='sm'
      >
        {detailRecord && (
          <>
            <DialogTitle className='flex items-start justify-between gap-3'>
              <Box>
                <Typography variant='h6' className='font-semibold'>
                  Detail Absensi
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {detailRecord.id} · {detailRecord.participantId}
                </Typography>
              </Box>
              <IconButton size='small' onClick={() => setDetailRecord(null)}>
                <i className='tabler-x text-xl' />
              </IconButton>
            </DialogTitle>

            <DialogContent dividers>
              <Box className='flex flex-col gap-4'>
                <Box className='flex items-center gap-3'>
                  <Avatar
                    src={detailRecord.avatar || undefined}
                    sx={{ width: 52, height: 52 }}
                  >
                    {detailRecord.name.charAt(0)}
                  </Avatar>
                  <Box>
                    <Typography variant='subtitle1' className='font-semibold'>
                      {detailRecord.name}
                    </Typography>
                    <Typography variant='body2' color='text.secondary'>
                      {detailRecord.email}
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      {detailRecord.institution}
                    </Typography>
                  </Box>
                </Box>

                <Divider />

                <InfoGrid
                  items={[
                    ['Status', statusConfig[detailRecord.status].label],
                    [
                      'Jam check-in',
                      detailRecord.checkIn ?? 'Tidak ada check-in'
                    ],
                    ['Metode', methodLabels[detailRecord.method]],
                    [
                      'Pencatat terakhir',
                      `${detailRecord.recordedBy.name} · ${detailRecord.recordedBy.role}`
                    ],
                    ['Waktu pencatatan', formatDateTime(detailRecord.recordedAt)],
                    [
                      'Alasan izin',
                      detailRecord.status === 'excused'
                        ? detailRecord.excuseReason || 'Belum ada alasan'
                        : '—'
                    ],
                    [
                      'Verifikasi izin',
                      detailRecord.status === 'excused'
                        ? detailRecord.excuseVerified
                          ? `Terverifikasi oleh ${detailRecord.excuseVerifiedBy?.name ?? 'Admin'}`
                          : 'Belum diverifikasi'
                        : '—'
                    ],
                    [
                      'Waktu verifikasi',
                      formatDateTime(detailRecord.excuseVerifiedAt)
                    ],
                    ['Catatan', detailRecord.notes || '—']
                  ]}
                />

                {detailRecord.attachment && (
                  <Box className='rounded-lg border border-divider p-3'>
                    <Typography variant='body2' className='mb-2 font-medium'>
                      Lampiran izin
                    </Typography>
                    <Box className='flex items-center gap-2'>
                      <i className='tabler-paperclip text-lg text-primary' />
                      <Typography variant='body2' className='flex-1 break-all'>
                        {detailRecord.attachment.name}
                      </Typography>
                      {detailRecord.attachment.url !== '#dummy-attachment' && (
                        <Button
                          size='small'
                          onClick={() =>
                            window.open(detailRecord.attachment!.url, '_blank')
                          }
                        >
                          Lihat
                        </Button>
                      )}
                    </Box>
                  </Box>
                )}

                {detailRecord.status === 'excused' && (
                  <Button
                    variant='outlined'
                    disabled={busy}
                    color={detailRecord.excuseVerified ? 'warning' : 'success'}
                    startIcon={
                      <i
                        className={
                          detailRecord.excuseVerified
                            ? 'tabler-shield-x'
                            : 'tabler-shield-check'
                        }
                      />
                    }
                    onClick={() => toggleVerification(detailRecord)}
                  >
                    {detailRecord.excuseVerified
                      ? 'Batalkan verifikasi'
                      : 'Verifikasi izin'}
                  </Button>
                )}
              </Box>
            </DialogContent>

            <DialogActions>
              <Button
                startIcon={<i className='tabler-history' />}
                onClick={() => {
                  setAuditRecord(detailRecord)
                  setDetailRecord(null)
                }}
              >
                Riwayat
              </Button>
              <Button
                variant='contained'
                startIcon={<i className='tabler-edit' />}
                disabled={busy || activeSession?.status === 'cancelled'}
                onClick={() => {
                  openEditRecord(detailRecord)
                  setDetailRecord(null)
                }}
              >
                Koreksi
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* ATTENDANCE CORRECTION DIALOG */}

      <Dialog
        open={Boolean(editRecord)}
        onClose={() => setEditRecord(null)}
        fullWidth
        maxWidth='sm'
      >
        <DialogTitle className='flex items-start gap-3'>
          <Avatar
            variant='rounded'
            className='bs-11 is-11 bg-primaryLight text-primary'
          >
            <i className='tabler-edit text-xl' />
          </Avatar>
          <Box className='flex-1'>
            <Typography variant='h6' className='font-semibold'>
              Koreksi Absensi
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              {editRecord?.name} · {editRecord?.participantId}
            </Typography>
          </Box>
          <IconButton size='small' onClick={() => setEditRecord(null)}>
            <i className='tabler-x text-xl' />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent>
          <Box className='flex flex-col gap-4 pt-4'>
            <TextField
              select
              fullWidth
              label='Status kehadiran'
              value={editStatus}
              onChange={event => {
                setEditStatus(event.target.value as AttendanceStatus)
                setEditError('')
              }}
            >
              <MenuItem value='present'>Hadir</MenuItem>
              <MenuItem value='late'>Terlambat</MenuItem>
              <MenuItem value='excused'>Izin</MenuItem>
              <MenuItem value='absent'>Belum hadir</MenuItem>
            </TextField>

            <TextField
              select
              fullWidth
              label='Metode pencatatan'
              value={editMethod}
              onChange={event =>
                setEditMethod(event.target.value as AttendanceMethodKey)
              }
            >
              <MenuItem value='self'>Mandiri oleh peserta</MenuItem>
              <MenuItem value='face-recognition'>Face recognition</MenuItem>
              <MenuItem value='qr-code'>QR code</MenuItem>
              <MenuItem value='manual'>Manual oleh pelatih / admin</MenuItem>
            </TextField>

            {(editStatus === 'present' || editStatus === 'late') && (
              <TextField
                fullWidth
                label='Jam check-in sebenarnya'
                type='time'
                value={editCheckIn}
                onChange={event => setEditCheckIn(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                helperText='Bukan waktu admin melakukan koreksi.'
              />
            )}

            {editStatus === 'excused' && (
              <>
                <TextField
                  fullWidth
                  label='Alasan izin'
                  required
                  multiline
                  minRows={2}
                  value={editExcuseReason}
                  onChange={event => setEditExcuseReason(event.target.value)}
                  placeholder='Contoh: sakit atau keperluan keluarga.'
                />

                <Box>
                  <Typography variant='body2' className='mb-2 font-medium'>
                    Lampiran pendukung (opsional)
                  </Typography>

                  <Button
                    component='label'
                    variant='outlined'
                    startIcon={<i className='tabler-paperclip' />}
                  >
                    Pilih file
                    <input
                      hidden
                      type='file'
                      accept='.pdf,.jpg,.jpeg,.png,.doc,.docx'
                      onChange={event =>
                        handleAttachment(event.target.files?.[0] ?? null)
                      }
                    />
                  </Button>

                  {editAttachment && !removeAttachment && (
                    <Box className='mt-2 flex items-center gap-2'>
                      <i className='tabler-file-description text-lg' />
                      <Typography variant='body2' className='flex-1 break-all'>
                        {editAttachment.name}
                      </Typography>
                      <IconButton
                        size='small'
                        color='error'
                        onClick={() => setRemoveAttachment(true)}
                      >
                        <i className='tabler-trash' />
                      </IconButton>
                    </Box>
                  )}

                  <Typography
                    variant='caption'
                    color='text.secondary'
                    display='block'
                    className='mt-1'
                  >
                    Surat izin tidak wajib dilampirkan.
                  </Typography>
                </Box>

                <TextField
                  select
                  fullWidth
                  label='Verifikasi izin'
                  value={editVerified ? 'yes' : 'no'}
                  onChange={event => setEditVerified(event.target.value === 'yes')}
                >
                  <MenuItem value='no'>Belum diverifikasi</MenuItem>
                  <MenuItem value='yes'>Terverifikasi oleh admin</MenuItem>
                </TextField>
              </>
            )}

            <TextField
              fullWidth
              multiline
              minRows={2}
              label='Catatan'
              value={editNotes}
              onChange={event => setEditNotes(event.target.value)}
              placeholder='Catatan tambahan (opsional)'
            />

            <TextField
              fullWidth
              multiline
              minRows={2}
              label='Alasan koreksi'
              required
              value={editReason}
              onChange={event => {
                setEditReason(event.target.value)
                setEditError('')
              }}
              error={Boolean(editError)}
              helperText={
                editError || 'Wajib diisi agar perubahan dapat ditelusuri.'
              }
            />

            <Box className='rounded-lg border border-divider p-3'>
              <Typography variant='caption' color='text.secondary'>
                Dicatat oleh
              </Typography>
              <Box className='mt-2 flex items-center gap-2'>
                <Avatar
                  src={currentActor.avatar || undefined}
                  sx={{ width: 32, height: 32 }}
                >
                  {currentActor.name.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant='body2' className='font-medium'>
                    {currentActor.name}
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    Admin · waktu koreksi otomatis
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
        </DialogContent>

        <Divider />

        <DialogActions className='px-6 py-4'>
          <Button color='secondary' onClick={() => setEditRecord(null)}>
            Batal
          </Button>
          <Button
            variant='contained'
            disabled={busy}
            startIcon={<i className='tabler-device-floppy' />}
            onClick={saveRecordCorrection}
          >
            Simpan koreksi
          </Button>
        </DialogActions>
      </Dialog>

      {/* AUDIT LOG DIALOG */}

      <Dialog
        open={Boolean(auditRecord)}
        onClose={() => setAuditRecord(null)}
        fullWidth
        maxWidth='sm'
      >
        <DialogTitle className='flex items-center justify-between gap-3'>
          <Box>
            <Typography variant='h6' className='font-semibold'>
              Riwayat Perubahan
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              {auditRecord?.id} · {auditRecord?.name}
            </Typography>
          </Box>
          <IconButton size='small' onClick={() => setAuditRecord(null)}>
            <i className='tabler-x text-xl' />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          {!auditRecord?.auditLogs.length ? (
            <Box className='flex flex-col items-center gap-2 py-8 text-center'>
              <i className='tabler-history text-4xl text-textSecondary' />
              <Typography variant='body1' className='font-medium'>
                Belum ada riwayat perubahan
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Koreksi berikutnya akan tercatat di sini.
              </Typography>
            </Box>
          ) : (
            <Box className='flex flex-col'>
              {auditRecord.auditLogs
                .slice()
                .reverse()
                .map((log, index) => (
                  <Box key={log.id}>
                    <Box className='flex gap-3 py-3'>
                      <Avatar
                        src={log.actor.avatar || undefined}
                        sx={{ width: 36, height: 36 }}
                      >
                        {log.actor.name.charAt(0)}
                      </Avatar>
                      <Box className='min-w-0 flex-1'>
                        <Typography variant='body2' className='font-semibold'>
                          {log.action}
                        </Typography>
                        <Typography
                          variant='body2'
                          color='text.secondary'
                          className='mt-1'
                        >
                          {log.description}
                        </Typography>
                        <Typography
                          variant='caption'
                          display='block'
                          className='mt-1'
                        >
                          {log.actor.name} · {log.actor.role}
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          {formatDateTime(log.timestamp)}
                        </Typography>
                      </Box>
                    </Box>
                    {index < auditRecord.auditLogs.length - 1 && <Divider />}
                  </Box>
                ))}
            </Box>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setAuditRecord(null)}>Tutup</Button>
        </DialogActions>
      </Dialog>

      {/* SCHEDULE AUDIT SUMMARY */}

      {scheduleLogs.length > 0 && (
        <Card>
          <CardContent className='flex flex-col gap-3 p-4 sm:p-5'>
            <Typography variant='h6' className='font-semibold'>
              Riwayat Koreksi Jadwal
            </Typography>
            {scheduleLogs
              .slice()
              .reverse()
              .map(log => (
                <Box key={log.id} className='flex items-start gap-3'>
                  <Avatar
                    src={log.actor.avatar || undefined}
                    sx={{ width: 32, height: 32 }}
                  >
                    {log.actor.name.charAt(0)}
                  </Avatar>
                  <Box className='min-w-0 flex-1'>
                    <Typography variant='body2' className='font-medium'>
                      {log.actor.name} · {log.actor.role}
                    </Typography>
                    <Typography variant='body2' color='text.secondary'>
                      {log.description}
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      {formatDateTime(log.timestamp)}
                    </Typography>
                  </Box>
                </Box>
              ))}
          </CardContent>
        </Card>
      )}
    </Box>
  )
}

type SessionInfoProps = {
  icon: string
  label: string
  value: string
}

const SessionInfo = ({ icon, label, value }: SessionInfoProps) => (
  <Box className='flex min-w-0 items-start gap-2'>
    <i className={`${icon} mt-0.5 shrink-0 text-lg text-textSecondary`} />
    <Box className='min-w-0'>
      <Typography variant='caption' color='text.secondary'>
        {label}
      </Typography>
      <Typography variant='body2' className='break-words font-medium'>
        {value}
      </Typography>
    </Box>
  </Box>
)

function InfoGrid({ items }: { items: [string, string][] }) {
  return (
    <Box className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
      {items.map(([label, value]) => (
        <Box key={label} className='min-w-0'>
          <Typography
            variant='caption'
            color='text.secondary'
            className='block'
          >
            {label}
          </Typography>
          <Typography variant='body2' className='break-words font-medium'>
            {value || '—'}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}

export default AttendanceTab
