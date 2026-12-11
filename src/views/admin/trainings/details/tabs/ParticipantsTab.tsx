'use client'

import { useEffect, useMemo, useState } from 'react'

import Avatar from '@mui/material/Avatar'
import Alert from '@mui/material/Alert'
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
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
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
import LinearProgress from '@mui/material/LinearProgress'

import Swal from 'sweetalert2'
import { notify } from '@/libs/toast'

import type {
  ApplicantDocument as ServiceApplicantDocument,
  ApplicantRecord as ServiceApplicantRecord,
  ApplicantStatus as ServiceApplicantStatus,
  AttendanceStatusKey,
  DocumentStatus as ServiceDocumentStatus,
  ParticipantRecord as ServiceParticipantRecord,
  TrainingDetailRecord
} from '@/services/training-detail.service'

type Props = {
  data?: TrainingDetailRecord
  busy?: boolean
  canSoftDelete?: boolean
  onSelectApplicantDecision?: (payload: {
    applicantId: string
    status: ServiceApplicantStatus
    reviewerName: string
    decisionNote: string
    documents: Array<{ id: string; status: ServiceDocumentStatus }>
  }) => Promise<void> | void
  onChangeParticipantAttendance?: (payload: {
    participantId: string
    attendance: AttendanceStatusKey
  }) => Promise<void> | void
  onSoftDeleteParticipant?: (payload: {
    participantId: string
    reason?: string
  }) => Promise<void> | void
  onRestoreParticipant?: (payload: {
    participantId: string
  }) => Promise<void> | void
}

type ApplicantStatus = ServiceApplicantStatus
type DocumentStatus = ServiceDocumentStatus
type AttendanceStatus = AttendanceStatusKey
type ApplicantDocument = ServiceApplicantDocument
type Applicant = ServiceApplicantRecord
type Participant = ServiceParticipantRecord

const statusConfig: Record<
  ApplicantStatus,
  {
    label: string
    color: 'warning' | 'success' | 'error' | 'info'
  }
> = {
  pending: { label: 'Menunggu keputusan', color: 'warning' },
  approved: { label: 'Lolos seleksi', color: 'success' },
  rejected: { label: 'Ditolak', color: 'error' },
  waiting: { label: 'Daftar tunggu', color: 'info' },
  revision: { label: 'Perlu perbaikan', color: 'warning' }
}

const documentConfig: Record<
  DocumentStatus,
  {
    label: string
    color: 'warning' | 'success' | 'error' | 'info'
  }
> = {
  pending: { label: 'Belum diperiksa', color: 'info' },
  verified: { label: 'Terverifikasi', color: 'success' },
  invalid: { label: 'Tidak valid', color: 'error' },
  missing: { label: 'Belum diunggah', color: 'warning' }
}

const attendanceConfig: Record<
  AttendanceStatus,
  {
    label: string
    color: 'info' | 'success' | 'warning' | 'error'
  }
> = {
  registered: { label: 'Terdaftar', color: 'info' },
  confirmed: { label: 'Terkonfirmasi', color: 'success' },
  attended: { label: 'Hadir', color: 'success' },
  absent: { label: 'Tidak hadir', color: 'error' }
}

const formatDate = (value: string) => {
  if (!value) return '—'

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(parsed)
}

const calculateAge = (dateOfBirth: string) => {
  if (!dateOfBirth) return 0

  const birth = new Date(`${dateOfBirth.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(birth.getTime())) return 0

  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()

  if (
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())
  ) {
    age--
  }

  return Math.max(0, age)
}

const StatCard = ({
                    label,
                    value,
                    hint,
                    icon,
                    color
                  }: {
  label: string
  value: number
  hint: string
  icon: string
  color: string
}) => (
  <Card variant='outlined' className='h-full transition-shadow hover:shadow-sm'>
    <CardContent className='flex items-start justify-between gap-3 p-5'>
      <Box className='min-w-0'>
        <Typography variant='body2' color='text.secondary'>
          {label}
        </Typography>
        <Typography variant='h4' className='mt-2 font-semibold tracking-tight'>
          {value}
        </Typography>
        <Typography
          variant='caption'
          color='text.secondary'
          className='mt-1 block'
        >
          {hint}
        </Typography>
      </Box>
      <Box
        className={`flex bs-12 is-12 shrink-0 items-center justify-center rounded-xl ${color}`}
      >
        <i className={`${icon} text-[26px]`} />
      </Box>
    </CardContent>
  </Card>
)

const ActionIcon = ({
                      title,
                      icon,
                      onClick,
                      color = 'default',
                      disabled = false
                    }: {
  title: string
  icon: string
  onClick: () => void
  color?: 'default' | 'primary' | 'success' | 'error' | 'warning'
  disabled?: boolean
}) => (
  <Tooltip title={title} arrow>
    <span>
      <IconButton
        size='small'
        color={color}
        disabled={disabled}
        onClick={onClick}
        aria-label={title}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          width: 34,
          height: 34
        }}
      >
        <i className={`${icon} text-[19px]`} />
      </IconButton>
    </span>
  </Tooltip>
)

const Field = ({
                 label,
                 value,
                 icon
               }: {
  label: string
  value: string
  icon?: string
}) => (
  <Box className='min-w-0'>
    <Typography variant='caption' color='text.secondary'>
      {label}
    </Typography>
    <Box className='mt-1 flex items-start gap-2'>
      {icon && (
        <i className={`${icon} mt-0.5 text-[18px] text-textSecondary`} />
      )}
      <Typography variant='body2' className='break-words font-medium'>
        {value || '—'}
      </Typography>
    </Box>
  </Box>
)

const ParticipantsTab = ({
                           data,
                           busy = false,
                           canSoftDelete = false,
                           onSelectApplicantDecision,
                           onChangeParticipantAttendance,
                           onSoftDeleteParticipant,
                           onRestoreParticipant
                         }: Props) => {
  const title = data?.title || 'Pelatihan'
  const slug = data?.slug || data?.id || 'pelatihan'

  const [workspace, setWorkspace] = useState<'applications' | 'participants'>(
    'applications'
  )
  const [applicants, setApplicants] = useState<Applicant[]>(
    data?.applicants ?? []
  )
  const [participants, setParticipants] = useState<Participant[]>(
    data?.participants ?? []
  )
  const [removedParticipants, setRemovedParticipants] = useState<Participant[]>(
    data?.removedParticipants ?? []
  )
  const [showRemoved, setShowRemoved] = useState(false)

  useEffect(() => {
    setApplicants(data?.applicants ?? [])
    setParticipants(data?.participants ?? [])
    setRemovedParticipants(data?.removedParticipants ?? [])
  }, [data?.applicants, data?.participants, data?.removedParticipants])

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(5)

  const [participantSearch, setParticipantSearch] = useState('')
  const [participantFilter, setParticipantFilter] = useState('all')
  const [participantPage, setParticipantPage] = useState(0)
  const [participantRows, setParticipantRows] = useState(5)

  const [profile, setProfile] = useState<Applicant | null>(null)
  const [editProfile, setEditProfile] = useState(false)
  const [decision, setDecision] = useState<
    'reject' | 'revision' | 'waiting' | null
  >(null)
  const [decisionNote, setDecisionNote] = useState('')
  const [reviewer, setReviewer] = useState('Administrator')
  const [error, setError] = useState('')
  const [participantProfile, setParticipantProfile] =
    useState<Participant | null>(null)
  const [editForm, setEditForm] = useState<Applicant | null>(null)

  const stats = useMemo(
    () => ({
      total: applicants.length,
      pending: applicants.filter(item => item.status === 'pending').length,
      incomplete: applicants.filter(item =>
        item.documents.some(
          doc => doc.status === 'missing' || doc.status === 'invalid'
        )
      ).length,
      approved: applicants.filter(item => item.status === 'approved').length
    }),
    [applicants]
  )

  const filteredApplicants = useMemo(() => {
    const query = search.trim().toLowerCase()

    return applicants.filter(item => {
      const matches =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query) ||
        item.phone.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query) ||
        item.occupation.toLowerCase().includes(query)

      return matches && (filter === 'all' || item.status === filter)
    })
  }, [applicants, search, filter])

  const filteredParticipants = useMemo(() => {
    const query = participantSearch.trim().toLowerCase()

    return participants.filter(item => {
      const matches =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query) ||
        item.occupation.toLowerCase().includes(query)

      return (
        matches &&
        (participantFilter === 'all' || item.attendance === participantFilter)
      )
    })
  }, [participants, participantSearch, participantFilter])

  const visibleApplicants = filteredApplicants.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  )
  const visibleParticipants = filteredParticipants.slice(
    participantPage * participantRows,
    participantPage * participantRows + participantRows
  )

  const openProfile = (item: Applicant, edit = false) => {
    setProfile(item)
    setEditForm({
      ...item,
      documents: item.documents.map(doc => ({ ...doc }))
    })
    setEditProfile(edit)
    setReviewer(item.reviewer || 'Administrator')
    setDecisionNote(item.decisionNote || '')
    setDecision(null)
    setError('')
  }

  const updateDocument = (id: string, status: DocumentStatus) => {
    if (!editForm) return

    setEditForm(current =>
      current
        ? {
          ...current,
          documents: current.documents.map(doc =>
            doc.id === id ? { ...doc, status } : doc
          )
        }
        : current
    )
  }

  const syncParticipantProfile = (updated: Applicant) => {
    setParticipants(current =>
      current.map(item =>
        item.applicantId === updated.id
          ? {
            ...item,
            avatar: updated.avatar,
            name: updated.name,
            email: updated.email,
            phone: updated.phone,
            occupation: updated.occupation,
            organization: updated.organization
          }
          : item
      )
    )
  }

  const saveProfile = () => {
    if (!editForm) return

    if (
      !editForm.name.trim() ||
      !editForm.email.trim() ||
      !editForm.phone.trim()
    ) {
      setError('Nama, email, dan nomor telepon wajib diisi.')
      return
    }

    setApplicants(current =>
      current.map(item => (item.id === editForm.id ? editForm : item))
    )
    syncParticipantProfile(editForm)
    setProfile(editForm)
    setEditProfile(false)
    setError('')
  }

  const applyDecision = async (
    status: Exclude<ApplicantStatus, 'pending'>
  ) => {
    if (!profile || !editForm) return

    if (!reviewer.trim()) {
      setError('Nama pegawai yang mengambil keputusan wajib diisi.')
      return
    }

    if (
      status === 'approved' &&
      editForm.documents.some(doc => doc.status !== 'verified')
    ) {
      setError('Verifikasi semua dokumen sebelum meloloskan pendaftar.')
      return
    }

    if (status !== 'approved' && !decisionNote.trim()) {
      setError('Catatan keputusan wajib diisi.')
      return
    }

    const today = new Date().toISOString().slice(0, 10)
    const reviewerTrimmed = reviewer.trim()
    const noteTrimmed = decisionNote.trim()

    const updated: Applicant = {
      ...editForm,
      status,
      reviewer: reviewerTrimmed,
      reviewedAt: today,
      decisionNote: noteTrimmed
    }

    setApplicants(current =>
      current.map(item => (item.id === updated.id ? updated : item))
    )

    if (status === 'approved') {
      setParticipants(current => {
        const existing = current.find(item => item.applicantId === updated.id)

        if (existing) {
          return current.map(item =>
            item.applicantId === updated.id
              ? {
                ...item,
                avatar: updated.avatar,
                name: updated.name,
                email: updated.email,
                phone: updated.phone,
                occupation: updated.occupation,
                organization: updated.organization,
                approvedAt: today,
                reviewer: reviewerTrimmed
              }
              : item
          )
        }

        return [
          ...current,
          {
            id: `PST-${String(current.length + 1).padStart(3, '0')}`,
            applicantId: updated.id,
            avatar: updated.avatar,
            name: updated.name,
            email: updated.email,
            phone: updated.phone,
            occupation: updated.occupation,
            organization: updated.organization,
            approvedAt: today,
            reviewer: reviewerTrimmed,
            attendance: 'registered'
          }
        ]
      })
    }

    try {
      await onSelectApplicantDecision?.({
        applicantId: updated.id,
        status,
        reviewerName: reviewerTrimmed,
        decisionNote: noteTrimmed,
        documents: updated.documents.map(doc => ({
          id: doc.id,
          status: doc.status
        }))
      })

      setProfile(null)
      setEditForm(null)
      setDecision(null)
      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan keputusan seleksi.'
      )
    }
  }

  const handleAttendanceChange = async (
    participantId: string,
    attendance: AttendanceStatus
  ) => {
    setParticipants(current =>
      current.map(row =>
        row.id === participantId ? { ...row, attendance } : row
      )
    )

    try {
      await onChangeParticipantAttendance?.({ participantId, attendance })
    } catch {
      setParticipants(data?.participants ?? [])
    }
  }

  const handleSoftDelete = async (item: Participant) => {
    if (!canSoftDelete || !onSoftDeleteParticipant) return

    const result = await Swal.fire({
      title: 'Hapus Peserta dari Kelas?',
      html: `Peserta <strong>${item.name}</strong> akan dinonaktifkan sementara (soft delete) dari daftar peserta aktif kelas ini.`,
      icon: 'warning',
      input: 'text',
      inputLabel: 'Alasan penghapusan (opsional)',
      inputPlaceholder: 'Contoh: Mengundurkan diri / pindah jadwal batch...',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus Peserta',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#d32f2f'
    })

    if (!result.isConfirmed) return

    try {
      await onSoftDeleteParticipant({
        participantId: item.id,
        reason: typeof result.value === 'string' ? result.value : undefined
      })
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Gagal menghapus peserta.'
      )
    }
  }

  const handleRestore = async (item: Participant) => {
    if (!canSoftDelete || !onRestoreParticipant) return

    const result = await Swal.fire({
      title: 'Pulihkan Peserta?',
      html: `Peserta <strong>${item.name}</strong> akan diaktifkan kembali ke daftar peserta pelatihan.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, Pulihkan',
      cancelButtonText: 'Batal'
    })

    if (!result.isConfirmed) return

    try {
      await onRestoreParticipant({ participantId: item.id })
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Gagal memulihkan peserta.'
      )
    }
  }

  const exportCsv = (
    headers: string[],
    rows: (string | number)[][],
    filename: string
  ) => {
    const csv = [headers, ...rows]
      .map(row =>
        row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n')

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')

    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  const exportApplications = () =>
    exportCsv(
      [
        'ID',
        'Nama',
        'NIK',
        'Email',
        'Telepon',
        'Status pekerjaan',
        'Pekerjaan',
        'Organisasi',
        'Tanggal daftar',
        'Status',
        'Reviewer',
        'Tanggal keputusan',
        'Catatan'
      ],
      filteredApplicants.map(item => [
        item.id,
        item.name,
        item.nik,
        item.email,
        item.phone,
        item.employmentStatus,
        item.occupation,
        item.organization,
        item.registeredAt,
        statusConfig[item.status].label,
        item.reviewer,
        item.reviewedAt,
        item.decisionNote
      ]),
      `pendaftaran-${slug}.csv`
    )

  const exportParticipants = () =>
    exportCsv(
      [
        'ID Peserta',
        'ID Pendaftaran',
        'Nama',
        'Email',
        'Telepon',
        'Pekerjaan',
        'Organisasi',
        'Tanggal lolos',
        'Reviewer',
        'Status'
      ],
      filteredParticipants.map(item => [
        item.id,
        item.applicantId,
        item.name,
        item.email,
        item.phone,
        item.occupation,
        item.organization,
        item.approvedAt,
        item.reviewer,
        attendanceConfig[item.attendance].label
      ]),
      `peserta-${slug}.csv`
    )

  const renderStatus = (status: ApplicantStatus) => (
    <Chip
      size='small'
      variant='tonal'
      color={statusConfig[status].color}
      label={statusConfig[status].label}
    />
  )

  const documentProgress = (item: Applicant) => {
    const verified = item.documents.filter(
      doc => doc.status === 'verified'
    ).length

    return {
      verified,
      total: item.documents.length,
      percentage: item.documents.length
        ? Math.round((verified / item.documents.length) * 100)
        : 0,
      issues: item.documents.filter(
        doc => doc.status === 'missing' || doc.status === 'invalid'
      ).length
    }
  }

  return (
    <Box className='flex flex-col gap-5'>
      <Box>
        <Typography variant='h5' className='font-semibold'>
          Pendaftaran & Peserta
        </Typography>
        <Typography variant='body2' color='text.secondary' className='mt-1'>
          Verifikasi administrasi dan kelola peserta program {title}.
        </Typography>
      </Box>

      <Box className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        <StatCard
          label='Pendaftar masuk'
          value={stats.total}
          hint='Seluruh permohonan'
          icon='tabler-users'
          color='bg-primary/10 text-primary'
        />
        <StatCard
          label='Menunggu keputusan'
          value={stats.pending}
          hint='Perlu ditindaklanjuti'
          icon='tabler-clipboard-check'
          color='bg-warning/10 text-warning'
        />
        <StatCard
          label='Berkas bermasalah'
          value={stats.incomplete}
          hint='Belum lengkap atau tidak valid'
          icon='tabler-file-alert'
          color='bg-error/10 text-error'
        />
        <StatCard
          label='Lolos seleksi'
          value={stats.approved}
          hint='Sudah menjadi peserta'
          icon='tabler-user-check'
          color='bg-success/10 text-success'
        />
      </Box>

      <Card>
        <Box className='border-b px-4 pt-2'>
          <Tabs
            value={workspace}
            onChange={(_, value: 'applications' | 'participants') =>
              setWorkspace(value)
            }
            variant='scrollable'
            scrollButtons='auto'
            allowScrollButtonsMobile
          >
            <Tab
              value='applications'
              icon={<i className='tabler-file-text text-lg' />}
              iconPosition='start'
              label={
                <Box className='flex items-center gap-2'>
                  Pendaftaran <Chip size='small' label={applicants.length} />
                </Box>
              }
            />
            <Tab
              value='participants'
              icon={<i className='tabler-users text-lg' />}
              iconPosition='start'
              label={
                <Box className='flex items-center gap-2'>
                  Peserta Terdaftar{' '}
                  <Chip size='small' label={participants.length} />
                </Box>
              }
            />
          </Tabs>
        </Box>

        {workspace === 'applications' && (
          <CardContent className='flex flex-col gap-5 p-5'>
            <Box className='flex flex-wrap items-start justify-between gap-3'>
              <Box>
                <Typography variant='h6' className='font-semibold'>
                  Seleksi Pendaftaran
                </Typography>
                <Typography
                  variant='body2'
                  color='text.secondary'
                  className='mt-1'
                >
                  Periksa profil, verifikasi dokumen, dan tentukan keputusan
                  seleksi.
                </Typography>
              </Box>
              <Button
                variant='outlined'
                startIcon={<i className='tabler-download text-lg' />}
                onClick={exportApplications}
              >
                Ekspor data
              </Button>
            </Box>

            <Alert
              severity='info'
              icon={<i className='tabler-shield-check text-xl' />}
            >
              Pendaftar menjadi peserta setelah seluruh dokumen terverifikasi dan
              admin menyetujui seleksi.
            </Alert>

            <Box className='flex flex-col gap-3 md:flex-row md:items-center'>
              <TextField
                fullWidth
                size='small'
                placeholder='Cari nama, email, pekerjaan, atau ID...'
                value={search}
                onChange={event => {
                  setSearch(event.target.value)
                  setPage(0)
                }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position='start'>
                        <i className='tabler-search text-lg' />
                      </InputAdornment>
                    )
                  }
                }}
              />
              <Select
                size='small'
                value={filter}
                onChange={event => {
                  setFilter(event.target.value)
                  setPage(0)
                }}
                className='min-w-[190px]'
                aria-label='Filter keputusan'
              >
                <MenuItem value='all'>Semua keputusan</MenuItem>
                <MenuItem value='pending'>Menunggu keputusan</MenuItem>
                <MenuItem value='approved'>Lolos seleksi</MenuItem>
                <MenuItem value='revision'>Perlu perbaikan</MenuItem>
                <MenuItem value='waiting'>Daftar tunggu</MenuItem>
                <MenuItem value='rejected'>Ditolak</MenuItem>
              </Select>
            </Box>

            <TableContainer>
              <Table sx={{ minWidth: 960 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Pendaftar</TableCell>
                    <TableCell>Profil</TableCell>
                    <TableCell>Kelengkapan</TableCell>
                    <TableCell>Keputusan</TableCell>
                    <TableCell>Reviewer</TableCell>
                    <TableCell align='right'>Aksi</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visibleApplicants.map(item => {
                    const progress = documentProgress(item)

                    return (
                      <TableRow key={item.id} hover>
                        <TableCell sx={{ minWidth: 225 }}>
                          <Box className='flex items-center gap-3'>
                            <Avatar
                              src={item.avatar || undefined}
                              alt={item.name}
                              sx={{ width: 44, height: 44 }}
                            >
                              {item.name?.charAt(0)}
                            </Avatar>
                            <Box className='min-w-0'>
                              <Typography
                                variant='body2'
                                className='font-semibold'
                              >
                                {item.name}
                              </Typography>
                              <Typography
                                variant='caption'
                                color='text.secondary'
                                className='block'
                              >
                                {item.email}
                              </Typography>
                              <Typography
                                variant='caption'
                                color='text.disabled'
                              >
                                {item.id}
                              </Typography>
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell sx={{ minWidth: 155 }}>
                          <Typography variant='body2'>
                            {calculateAge(item.birthDate)} tahun ·{' '}
                            {item.education}
                          </Typography>
                          <Chip
                            size='small'
                            variant='tonal'
                            color={
                              item.employmentStatus === 'Belum bekerja'
                                ? 'warning'
                                : 'info'
                            }
                            label={item.employmentStatus}
                            className='mt-1'
                          />
                          <Typography
                            variant='caption'
                            color='text.secondary'
                            className='mt-1 block'
                          >
                            {item.occupation}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ minWidth: 140 }}>
                          <Box className='flex flex-col gap-2'>
                            <Box className='flex items-center justify-between gap-2'>
                              <Typography variant='body2'>
                                {progress.verified}/{progress.total} dokumen
                              </Typography>
                              <Typography
                                variant='caption'
                                color='text.secondary'
                              >
                                {progress.percentage}%
                              </Typography>
                            </Box>
                            <LinearProgress
                              variant='determinate'
                              value={progress.percentage}
                              color={
                                progress.percentage === 100
                                  ? 'success'
                                  : 'primary'
                              }
                              sx={{ height: 5, borderRadius: 4 }}
                            />
                            {progress.issues > 0 && (
                              <Typography
                                variant='caption'
                                color='warning.main'
                              >
                                {progress.issues} perlu diperbaiki
                              </Typography>
                            )}
                          </Box>
                        </TableCell>
                        <TableCell sx={{ minWidth: 165 }}>
                          {renderStatus(item.status)}
                          {(item.status === 'rejected' ||
                              item.status === 'revision' ||
                              item.status === 'waiting') &&
                            item.decisionNote && (
                              <Typography
                                variant='caption'
                                color={
                                  item.status === 'rejected'
                                    ? 'error.main'
                                    : 'text.secondary'
                                }
                                className='mt-1 block'
                                sx={{
                                  whiteSpace: 'normal',
                                  overflowWrap: 'anywhere',
                                  maxWidth: 200
                                }}
                              >
                                {item.status === 'rejected'
                                  ? 'Alasan: '
                                  : 'Catatan: '}
                                {item.decisionNote}
                              </Typography>
                            )}
                        </TableCell>
                        <TableCell sx={{ minWidth: 140 }}>
                          <Typography variant='body2'>
                            {item.reviewer || 'Belum diputuskan'}
                          </Typography>
                          <Typography variant='caption' color='text.secondary'>
                            {formatDate(item.reviewedAt)}
                          </Typography>
                        </TableCell>
                        <TableCell align='right'>
                          <Box className='flex justify-end gap-1'>
                            <ActionIcon
                              title='Lihat profil lengkap'
                              icon='tabler-eye'
                              onClick={() => openProfile(item)}
                            />
                            <ActionIcon
                              title='Edit profil pendaftar'
                              icon='tabler-edit'
                              onClick={() => openProfile(item, true)}
                            />
                            <ActionIcon
                              title='Loloskan seleksi'
                              icon='tabler-check'
                              color='success'
                              disabled={item.status === 'approved' || busy}
                              onClick={() => openProfile(item)}
                            />
                            <ActionIcon
                              title='Tindakan seleksi'
                              icon='tabler-dots-vertical'
                              onClick={() => openProfile(item)}
                            />
                          </Box>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {visibleApplicants.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6}>
                        <Box className='flex flex-col items-center gap-2 py-12 text-center'>
                          <i className='tabler-search text-4xl text-textSecondary' />
                          <Typography className='font-semibold'>
                            Pendaftar tidak ditemukan
                          </Typography>
                          <Typography variant='body2' color='text.secondary'>
                            Coba ubah kata kunci atau filter.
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
              count={filteredApplicants.length}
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
        )}

        {workspace === 'participants' && (
          <CardContent className='flex flex-col gap-5 p-5'>
            <Box className='flex flex-wrap items-start justify-between gap-3'>
              <Box>
                <Typography variant='h6' className='font-semibold'>
                  Peserta Terdaftar
                </Typography>
                <Typography
                  variant='body2'
                  color='text.secondary'
                  className='mt-1'
                >
                  Peserta yang telah lolos seleksi dan dapat dikelola oleh admin.
                </Typography>
              </Box>
              <Button
                variant='outlined'
                startIcon={<i className='tabler-download text-lg' />}
                onClick={exportParticipants}
              >
                Ekspor peserta
              </Button>
            </Box>

            <Box className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
              {[
                {
                  label: 'Total peserta',
                  value: participants.length,
                  icon: 'tabler-users',
                  tone: 'bg-primary/10 text-primary'
                },
                {
                  label: 'Hadir / Terkonfirmasi',
                  value: participants.filter(
                    item =>
                      item.attendance === 'confirmed' ||
                      item.attendance === 'attended'
                  ).length,
                  icon: 'tabler-circle-check',
                  tone: 'bg-success/10 text-success'
                },
                {
                  label: 'Terdaftar',
                  value: participants.filter(
                    item => item.attendance === 'registered'
                  ).length,
                  icon: 'tabler-clock',
                  tone: 'bg-warning/10 text-warning'
                }
              ].map(item => (
                <Box
                  key={item.label}
                  className='flex items-center gap-3 rounded-xl border p-4'
                >
                  <Box
                    className={`flex bs-11 is-11 items-center justify-center rounded-lg ${item.tone}`}
                  >
                    <i className={`${item.icon} text-[22px]`} />
                  </Box>
                  <Box>
                    <Typography variant='body2' color='text.secondary'>
                      {item.label}
                    </Typography>
                    <Typography variant='h5' className='font-semibold'>
                      {item.value}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>

            <Divider />

            <Box className='flex flex-col gap-3 md:flex-row md:items-center'>
              <TextField
                fullWidth
                size='small'
                placeholder='Cari nama, email, pekerjaan, atau ID peserta...'
                value={participantSearch}
                onChange={event => {
                  setParticipantSearch(event.target.value)
                  setParticipantPage(0)
                }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position='start'>
                        <i className='tabler-search text-lg' />
                      </InputAdornment>
                    )
                  }
                }}
              />
              <Select
                size='small'
                value={participantFilter}
                onChange={event => {
                  setParticipantFilter(event.target.value)
                  setParticipantPage(0)
                }}
                className='min-w-[190px]'
                aria-label='Filter status keikutsertaan'
              >
                <MenuItem value='all'>Semua status</MenuItem>
                <MenuItem value='registered'>Terdaftar</MenuItem>
                <MenuItem value='confirmed'>Terkonfirmasi</MenuItem>
                <MenuItem value='attended'>Hadir</MenuItem>
                <MenuItem value='absent'>Tidak hadir</MenuItem>
              </Select>
            </Box>

            <TableContainer>
              <Table sx={{ minWidth: 900 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Peserta</TableCell>
                    <TableCell>Profil pekerjaan</TableCell>
                    <TableCell>Tanggal lolos</TableCell>
                    <TableCell>Disetujui oleh</TableCell>
                    <TableCell>Keikutsertaan</TableCell>
                    <TableCell align='right'>Aksi</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visibleParticipants.map(item => (
                    <TableRow key={item.id} hover>
                      <TableCell sx={{ minWidth: 230 }}>
                        <Box className='flex items-center gap-3'>
                          <Avatar
                            src={item.avatar || undefined}
                            alt={item.name}
                            sx={{ width: 44, height: 44 }}
                          >
                            {item.name?.charAt(0)}
                          </Avatar>
                          <Box className='min-w-0'>
                            <Typography
                              variant='body2'
                              className='font-semibold'
                            >
                              {item.name}
                            </Typography>
                            <Typography
                              variant='caption'
                              color='text.secondary'
                              className='block'
                            >
                              {item.email}
                            </Typography>
                            <Typography
                              variant='caption'
                              color='text.disabled'
                            >
                              {item.id}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant='body2'>
                          {item.occupation}
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          {item.organization}
                        </Typography>
                      </TableCell>
                      <TableCell>{formatDate(item.approvedAt)}</TableCell>
                      <TableCell>{item.reviewer}</TableCell>
                      <TableCell>
                        <Select
                          size='small'
                          variant='standard'
                          disableUnderline
                          disabled={busy}
                          value={item.attendance}
                          onChange={event =>
                            handleAttendanceChange(
                              item.id,
                              event.target.value as AttendanceStatus
                            )
                          }
                          renderValue={value => (
                            <Chip
                              size='small'
                              variant='tonal'
                              color={
                                attendanceConfig[value as AttendanceStatus]
                                  .color
                              }
                              label={
                                attendanceConfig[value as AttendanceStatus]
                                  .label
                              }
                            />
                          )}
                          aria-label={`Status keikutsertaan ${item.name}`}
                        >
                          <MenuItem value='registered'>Terdaftar</MenuItem>
                          <MenuItem value='confirmed'>Terkonfirmasi</MenuItem>
                          <MenuItem value='attended'>Hadir</MenuItem>
                          <MenuItem value='absent'>Tidak hadir</MenuItem>
                        </Select>
                      </TableCell>
                      <TableCell align='right'>
                        <Box className='flex justify-end gap-1'>
                          <ActionIcon
                            title='Lihat profil peserta'
                            icon='tabler-eye'
                            onClick={() => setParticipantProfile(item)}
                          />
                          <ActionIcon
                            title='Edit profil peserta'
                            icon='tabler-edit'
                            onClick={() => {
                              const applicant = applicants.find(
                                row => row.id === item.applicantId
                              )
                              if (applicant) openProfile(applicant, true)
                            }}
                          />
                          {canSoftDelete && (
                            <ActionIcon
                              title='Hapus peserta (soft delete)'
                              icon='tabler-trash'
                              color='error'
                              disabled={busy}
                              onClick={() => void handleSoftDelete(item)}
                            />
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                  {visibleParticipants.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6}>
                        <Box className='flex flex-col items-center gap-2 py-12 text-center'>
                          <i className='tabler-users text-4xl text-textSecondary' />
                          <Typography className='font-semibold'>
                            Peserta tidak ditemukan
                          </Typography>
                          <Typography variant='body2' color='text.secondary'>
                            Coba ubah kata kunci atau filter.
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
              count={filteredParticipants.length}
              page={participantPage}
              onPageChange={(_, nextPage) => setParticipantPage(nextPage)}
              rowsPerPage={participantRows}
              onRowsPerPageChange={event => {
                setParticipantRows(Number(event.target.value))
                setParticipantPage(0)
              }}
              rowsPerPageOptions={[5, 10, 25]}
              labelRowsPerPage='Baris per halaman'
              labelDisplayedRows={({ from, to, count }) =>
                `${from}–${to} dari ${count}`
              }
            />

            {canSoftDelete && removedParticipants.length > 0 && (
              <Box className='mt-2 flex flex-col gap-3 rounded-xl border border-dashed border-error/40 bg-error/5 p-4'>
                <Box className='flex flex-wrap items-center justify-between gap-2'>
                  <Box className='flex items-center gap-2'>
                    <i className='tabler-archive text-lg text-error' />
                    <Typography variant='subtitle2' className='font-semibold'>
                      Arsip Peserta Dihapus ({removedParticipants.length})
                    </Typography>
                  </Box>
                  <Button
                    size='small'
                    variant='tonal'
                    color={showRemoved ? 'secondary' : 'error'}
                    startIcon={
                      <i
                        className={
                          showRemoved ? 'tabler-chevron-up' : 'tabler-chevron-down'
                        }
                      />
                    }
                    onClick={() => setShowRemoved(prev => !prev)}
                  >
                    {showRemoved
                      ? 'Sembunyikan Arsip'
                      : `Peserta Dihapus (${removedParticipants.length})`}
                  </Button>
                </Box>

                {showRemoved && (
                  <TableContainer>
                    <Table size='small'>
                      <TableHead>
                        <TableRow>
                          <TableCell>Peserta</TableCell>
                          <TableCell>Pekerjaan &amp; Usaha</TableCell>
                          <TableCell>Tanggal Lolos</TableCell>
                          <TableCell align='right'>Aksi</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {removedParticipants.map(item => (
                          <TableRow key={item.id} hover>
                            <TableCell>
                              <Box className='flex items-center gap-2.5'>
                                <Avatar
                                  src={item.avatar || undefined}
                                  alt={item.name}
                                  sx={{ width: 34, height: 34 }}
                                >
                                  {item.name?.charAt(0)}
                                </Avatar>
                                <Box>
                                  <Typography variant='body2' className='font-semibold'>
                                    {item.name}
                                  </Typography>
                                  <Typography variant='caption' color='text.secondary'>
                                    {item.email}
                                  </Typography>
                                </Box>
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Typography variant='body2'>{item.occupation}</Typography>
                              <Typography variant='caption' color='text.secondary'>
                                {item.organization}
                              </Typography>
                            </TableCell>
                            <TableCell>{formatDate(item.approvedAt)}</TableCell>
                            <TableCell align='right'>
                              <Button
                                size='small'
                                variant='tonal'
                                color='success'
                                disabled={busy}
                                startIcon={<i className='tabler-restore' />}
                                onClick={() => void handleRestore(item)}
                              >
                                Pulihkan
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Box>
            )}
          </CardContent>
        )}
      </Card>

      <Dialog
        open={Boolean(profile && editForm)}
        onClose={() => {
          setProfile(null)
          setEditForm(null)
          setEditProfile(false)
          setDecision(null)
          setError('')
        }}
        fullWidth
        maxWidth='md'
      >
        {profile && editForm && (
          <>
            <DialogTitle className='flex items-center justify-between gap-3'>
              <Box>
                <Typography variant='h6' className='font-semibold'>
                  {editProfile
                    ? 'Edit Profil Pendaftar'
                    : 'Detail Profil Pendaftar'}
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {profile.id} · Terdaftar {formatDate(profile.registeredAt)}
                </Typography>
              </Box>
              <Box className='flex gap-1'>
                {!editProfile && (
                  <Tooltip title='Edit profil'>
                    <IconButton onClick={() => setEditProfile(true)}>
                      <i className='tabler-edit' />
                    </IconButton>
                  </Tooltip>
                )}
                <Tooltip title='Tutup'>
                  <IconButton onClick={() => setProfile(null)}>
                    <i className='tabler-x' />
                  </IconButton>
                </Tooltip>
              </Box>
            </DialogTitle>

            <DialogContent dividers>
              <Box className='flex flex-col gap-5'>
                {error && <Alert severity='warning'>{error}</Alert>}

                <Card variant='outlined'>
                  <CardContent className='flex flex-wrap items-center gap-4 p-4'>
                    <Avatar
                      src={editForm.avatar || undefined}
                      alt={editForm.name}
                      sx={{ width: 76, height: 76 }}
                    >
                      {editForm.name?.charAt(0)}
                    </Avatar>
                    <Box className='min-w-0 flex-1'>
                      <Typography variant='h5' className='font-semibold'>
                        {editForm.name}
                      </Typography>
                      <Typography variant='body2' color='text.secondary'>
                        {editForm.email}
                      </Typography>
                      <Box className='mt-2 flex flex-wrap gap-2'>
                        <Chip
                          size='small'
                          variant='tonal'
                          label={`${calculateAge(editForm.birthDate)} tahun`}
                        />
                        <Chip
                          size='small'
                          variant='tonal'
                          label={editForm.education}
                        />
                        {renderStatus(editForm.status)}
                      </Box>
                    </Box>
                  </CardContent>
                </Card>

                <Box>
                  <Typography
                    variant='subtitle1'
                    className='mb-3 font-semibold'
                  >
                    <i className='tabler-user-circle mr-2 align-middle text-lg' />
                    Identitas pribadi
                  </Typography>
                  <Box className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                    {editProfile ? (
                      <>
                        <TextField
                          size='small'
                          label='Nama lengkap'
                          value={editForm.name}
                          onChange={event =>
                            setEditForm({ ...editForm, name: event.target.value })
                          }
                          required
                        />
                        <TextField
                          size='small'
                          label='NIK'
                          value={editForm.nik}
                          onChange={event =>
                            setEditForm({ ...editForm, nik: event.target.value })
                          }
                        />
                        <TextField
                          size='small'
                          label='Tempat lahir'
                          value={editForm.birthPlace}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              birthPlace: event.target.value
                            })
                          }
                        />
                        <TextField
                          size='small'
                          label='Tanggal lahir'
                          type='date'
                          value={editForm.birthDate}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              birthDate: event.target.value
                            })
                          }
                          slotProps={{ inputLabel: { shrink: true } }}
                        />
                        <TextField
                          select
                          size='small'
                          label='Jenis kelamin'
                          value={editForm.gender}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              gender: event.target.value
                            })
                          }
                        >
                          <MenuItem value='Laki-laki'>Laki-laki</MenuItem>
                          <MenuItem value='Perempuan'>Perempuan</MenuItem>
                        </TextField>
                        <TextField
                          size='small'
                          label='URL avatar'
                          value={editForm.avatar}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              avatar: event.target.value
                            })
                          }
                        />
                      </>
                    ) : (
                      <>
                        <Field
                          label='NIK'
                          value={editForm.nik}
                          icon='tabler-id'
                        />
                        <Field
                          label='Tempat, tanggal lahir'
                          value={`${editForm.birthPlace}, ${formatDate(editForm.birthDate)}`}
                          icon='tabler-calendar'
                        />
                        <Field
                          label='Jenis kelamin'
                          value={editForm.gender}
                          icon='tabler-user'
                        />
                        <Field
                          label='Usia'
                          value={`${calculateAge(editForm.birthDate)} tahun`}
                          icon='tabler-calendar'
                        />
                      </>
                    )}
                  </Box>
                </Box>

                <Divider />

                <Box>
                  <Typography
                    variant='subtitle1'
                    className='mb-3 font-semibold'
                  >
                    <i className='tabler-address-book mr-2 align-middle text-lg' />
                    Kontak & domisili
                  </Typography>
                  <Box className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                    {editProfile ? (
                      <>
                        <TextField
                          size='small'
                          label='Email'
                          type='email'
                          value={editForm.email}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              email: event.target.value
                            })
                          }
                          required
                        />
                        <TextField
                          size='small'
                          label='Nomor telepon / WhatsApp'
                          value={editForm.phone}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              phone: event.target.value
                            })
                          }
                          required
                        />
                        <TextField
                          size='small'
                          label='Alamat domisili'
                          multiline
                          minRows={2}
                          value={editForm.address}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              address: event.target.value
                            })
                          }
                          className='sm:col-span-2'
                        />
                      </>
                    ) : (
                      <>
                        <Field
                          label='Email'
                          value={editForm.email}
                          icon='tabler-mail'
                        />
                        <Field
                          label='Nomor telepon'
                          value={editForm.phone}
                          icon='tabler-phone'
                        />
                        <Field
                          label='Alamat domisili'
                          value={editForm.address}
                          icon='tabler-map-pin'
                        />
                        <Field
                          label='Pendidikan terakhir'
                          value={editForm.education}
                          icon='tabler-school'
                        />
                      </>
                    )}
                  </Box>
                </Box>

                <Divider />

                <Box>
                  <Typography
                    variant='subtitle1'
                    className='mb-3 font-semibold'
                  >
                    <i className='tabler-briefcase mr-2 align-middle text-lg' />
                    Status pekerjaan
                  </Typography>
                  <Box className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                    {editProfile ? (
                      <>
                        <TextField
                          select
                          size='small'
                          label='Status pekerjaan'
                          value={editForm.employmentStatus}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              employmentStatus: event.target.value
                            })
                          }
                        >
                          <MenuItem value='Bekerja'>Sudah bekerja</MenuItem>
                          <MenuItem value='Belum bekerja'>Belum bekerja</MenuItem>
                          <MenuItem value='Wirausaha'>Wirausaha</MenuItem>
                        </TextField>
                        <TextField
                          size='small'
                          label='Pendidikan terakhir'
                          value={editForm.education}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              education: event.target.value
                            })
                          }
                        />
                        <TextField
                          size='small'
                          label='Pekerjaan saat ini'
                          value={editForm.occupation}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              occupation: event.target.value
                            })
                          }
                        />
                        <TextField
                          size='small'
                          label='Perusahaan / nama usaha'
                          value={editForm.organization}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              organization: event.target.value
                            })
                          }
                        />
                      </>
                    ) : (
                      <>
                        <Field
                          label='Status pekerjaan'
                          value={editForm.employmentStatus}
                          icon='tabler-user-check'
                        />
                        <Field
                          label='Pekerjaan saat ini'
                          value={editForm.occupation}
                          icon='tabler-briefcase'
                        />
                        <Field
                          label='Perusahaan / usaha'
                          value={editForm.organization}
                          icon='tabler-building'
                        />
                        <Field
                          label='Pendidikan terakhir'
                          value={editForm.education}
                          icon='tabler-school'
                        />
                      </>
                    )}
                  </Box>
                </Box>

                <Divider />

                <Box>
                  <Typography
                    variant='subtitle1'
                    className='mb-3 font-semibold'
                  >
                    <i className='tabler-target mr-2 align-middle text-lg' />
                    Motivasi & tujuan
                  </Typography>
                  <Box className='flex flex-col gap-3'>
                    {editProfile ? (
                      <>
                        <TextField
                          label='Motivasi mengikuti pelatihan'
                          multiline
                          minRows={3}
                          value={editForm.motivation}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              motivation: event.target.value
                            })
                          }
                        />
                        <TextField
                          label='Tujuan setelah pelatihan'
                          multiline
                          minRows={3}
                          value={editForm.goals}
                          onChange={event =>
                            setEditForm({
                              ...editForm,
                              goals: event.target.value
                            })
                          }
                        />
                      </>
                    ) : (
                      <>
                        <Box className='rounded-xl bg-actionHover p-4'>
                          <Typography variant='caption' color='text.secondary'>
                            Motivasi mengikuti pelatihan
                          </Typography>
                          <Typography variant='body2' className='mt-1'>
                            {editForm.motivation}
                          </Typography>
                        </Box>
                        <Box className='rounded-xl bg-actionHover p-4'>
                          <Typography variant='caption' color='text.secondary'>
                            Tujuan setelah pelatihan
                          </Typography>
                          <Typography variant='body2' className='mt-1'>
                            {editForm.goals}
                          </Typography>
                        </Box>
                      </>
                    )}
                  </Box>
                </Box>

                <Divider />

                <Box>
                  <Box className='mb-3 flex flex-wrap items-center justify-between gap-2'>
                    <Box>
                      <Typography
                        variant='subtitle1'
                        className='font-semibold'
                      >
                        <i className='tabler-files mr-2 align-middle text-lg' />
                        Dokumen persyaratan
                      </Typography>
                      <Typography variant='body2' color='text.secondary'>
                        Periksa setiap berkas secara manual.
                      </Typography>
                    </Box>
                    <Chip
                      size='small'
                      variant='tonal'
                      color={
                        editForm.documents.every(
                          doc => doc.status === 'verified'
                        )
                          ? 'success'
                          : 'warning'
                      }
                      label={`${editForm.documents.filter(doc => doc.status === 'verified').length}/${editForm.documents.length} terverifikasi`}
                    />
                  </Box>
                  <Box className='flex flex-col gap-3'>
                    {editForm.documents.map(doc => (
                      <Box
                        key={doc.id}
                        className='flex flex-wrap items-center gap-3 rounded-xl border p-3'
                      >
                        <Avatar variant='rounded' className='bg-actionHover'>
                          <i className='tabler-file-text text-xl' />
                        </Avatar>
                        <Box className='min-w-0 flex-1'>
                          <Typography variant='body2' className='font-medium'>
                            {doc.name}
                          </Typography>
                          <Typography
                            variant='caption'
                            color='text.secondary'
                            className='block'
                          >
                            {doc.description}
                          </Typography>
                          <Typography
                            variant='caption'
                            color='text.disabled'
                            className='block'
                          >
                            {doc.fileName}
                          </Typography>
                        </Box>
                        <Chip
                          size='small'
                          variant='tonal'
                          color={documentConfig[doc.status].color}
                          label={documentConfig[doc.status].label}
                        />
                        {editProfile ? (
                          <Select
                            size='small'
                            value={doc.status}
                            onChange={event =>
                              updateDocument(
                                doc.id,
                                event.target.value as DocumentStatus
                              )
                            }
                            sx={{ minWidth: 155 }}
                            aria-label={`Status ${doc.name}`}
                          >
                            <MenuItem value='pending'>Belum diperiksa</MenuItem>
                            <MenuItem value='verified'>Terverifikasi</MenuItem>
                            <MenuItem value='invalid'>Tidak valid</MenuItem>
                            <MenuItem value='missing'>Belum diunggah</MenuItem>
                          </Select>
                        ) : (
                          <Tooltip title='Tandai terverifikasi'>
                            <span>
                              <IconButton
                                size='small'
                                color='success'
                                disabled={doc.status === 'verified'}
                                onClick={() =>
                                  updateDocument(doc.id, 'verified')
                                }
                              >
                                <i className='tabler-check text-lg' />
                              </IconButton>
                            </span>
                          </Tooltip>
                        )}
                      </Box>
                    ))}
                  </Box>
                </Box>

                {!editProfile && (
                  <>
                    <Divider />
                    <Box>
                      <Typography
                        variant='subtitle1'
                        className='mb-3 font-semibold'
                      >
                        <i className='tabler-history mr-2 align-middle text-lg' />
                        Riwayat keputusan
                      </Typography>
                      <Box className='rounded-xl border p-4'>
                        <Box className='flex items-start gap-3'>
                          <Avatar>
                            {editForm.reviewer?.charAt(0) || 'A'}
                          </Avatar>
                          <Box className='min-w-0 flex-1'>
                            <Typography variant='body2' className='font-semibold'>
                              {editForm.reviewer || 'Belum ada keputusan'}
                            </Typography>
                            <Typography
                              variant='caption'
                              color='text.secondary'
                            >
                              {formatDate(editForm.reviewedAt)}
                            </Typography>
                            {editForm.decisionNote && (
                              <Typography variant='body2' className='mt-2'>
                                {editForm.decisionNote}
                              </Typography>
                            )}
                          </Box>
                          {renderStatus(editForm.status)}
                        </Box>
                      </Box>
                    </Box>

                    <Divider />

                    <Box>
                      <Typography
                        variant='subtitle1'
                        className='mb-3 font-semibold'
                      >
                        Tindakan seleksi
                      </Typography>
                      <TextField
                        fullWidth
                        size='small'
                        label='Pegawai yang mengambil keputusan'
                        value={reviewer}
                        onChange={event => setReviewer(event.target.value)}
                      />
                    </Box>

                    {decision && (
                      <Box className='rounded-xl border p-4'>
                        <Typography
                          variant='subtitle2'
                          className='mb-2 font-semibold'
                        >
                          {decision === 'reject'
                            ? 'Alasan penolakan'
                            : decision === 'revision'
                              ? 'Catatan perbaikan'
                              : 'Catatan daftar tunggu'}
                        </Typography>
                        <TextField
                          fullWidth
                          multiline
                          minRows={3}
                          size='small'
                          value={decisionNote}
                          onChange={event => setDecisionNote(event.target.value)}
                          placeholder='Tuliskan alasan dan tindak lanjut yang jelas...'
                        />
                        <Box className='mt-3 flex justify-end gap-2'>
                          <Button
                            color='inherit'
                            onClick={() => setDecision(null)}
                          >
                            Batal
                          </Button>
                          <Button
                            color={decision === 'reject' ? 'error' : 'primary'}
                            variant='contained'
                            disabled={busy}
                            onClick={() =>
                              applyDecision(
                                decision === 'reject'
                                  ? 'rejected'
                                  : decision === 'revision'
                                    ? 'revision'
                                    : 'waiting'
                              )
                            }
                          >
                            Simpan keputusan
                          </Button>
                        </Box>
                      </Box>
                    )}
                  </>
                )}
              </Box>
            </DialogContent>

            <DialogActions className='flex flex-wrap justify-between gap-2 p-4'>
              <Button
                color='inherit'
                onClick={() => {
                  setProfile(null)
                  setEditForm(null)
                  setEditProfile(false)
                  setDecision(null)
                  setError('')
                }}
              >
                Tutup
              </Button>

              <Box className='flex flex-wrap gap-2'>
                {editProfile ? (
                  <>
                    <Button
                      color='inherit'
                      onClick={() => {
                        setEditProfile(false)
                        setEditForm(profile)
                        setError('')
                      }}
                    >
                      Batal
                    </Button>
                    <Button
                      variant='contained'
                      startIcon={<i className='tabler-device-floppy text-lg' />}
                      onClick={saveProfile}
                    >
                      Simpan profil
                    </Button>
                  </>
                ) : !decision && profile.status !== 'approved' ? (
                  <>
                    <Button
                      variant='outlined'
                      color='warning'
                      disabled={busy}
                      startIcon={<i className='tabler-refresh text-lg' />}
                      onClick={() => {
                        setDecision('revision')
                        setDecisionNote('')
                        setError('')
                      }}
                    >
                      Minta perbaikan
                    </Button>
                    <Button
                      variant='outlined'
                      color='error'
                      disabled={busy}
                      startIcon={<i className='tabler-x text-lg' />}
                      onClick={() => {
                        setDecision('reject')
                        setDecisionNote('')
                        setError('')
                      }}
                    >
                      Tolak
                    </Button>
                    <Button
                      variant='outlined'
                      color='inherit'
                      disabled={busy}
                      onClick={() => {
                        setDecision('waiting')
                        setDecisionNote('')
                        setError('')
                      }}
                    >
                      Daftar tunggu
                    </Button>
                    <Button
                      variant='contained'
                      disabled={busy}
                      startIcon={<i className='tabler-user-check text-lg' />}
                      onClick={() => applyDecision('approved')}
                    >
                      Loloskan
                    </Button>
                  </>
                ) : null}
              </Box>
            </DialogActions>
          </>
        )}
      </Dialog>

      <Dialog
        open={Boolean(participantProfile)}
        onClose={() => setParticipantProfile(null)}
        fullWidth
        maxWidth='sm'
      >
        {participantProfile && (
          <>
            <DialogTitle className='flex items-center justify-between'>
              <Box>
                <Typography variant='h6' className='font-semibold'>
                  Profil Peserta
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {participantProfile.id}
                </Typography>
              </Box>
              <IconButton onClick={() => setParticipantProfile(null)}>
                <i className='tabler-x' />
              </IconButton>
            </DialogTitle>
            <DialogContent dividers>
              <Box className='flex items-center gap-4'>
                <Avatar
                  src={participantProfile.avatar || undefined}
                  alt={participantProfile.name}
                  sx={{ width: 68, height: 68 }}
                >
                  {participantProfile.name?.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant='h6' className='font-semibold'>
                    {participantProfile.name}
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    {participantProfile.email}
                  </Typography>
                  <Chip
                    size='small'
                    variant='tonal'
                    color='success'
                    label='Lolos seleksi'
                    className='mt-2'
                  />
                </Box>
              </Box>
              <Divider className='my-4' />
              <Box className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                <Field
                  label='Nomor telepon'
                  value={participantProfile.phone}
                  icon='tabler-phone'
                />
                <Field
                  label='Pekerjaan'
                  value={participantProfile.occupation}
                  icon='tabler-briefcase'
                />
                <Field
                  label='Perusahaan / usaha'
                  value={participantProfile.organization}
                  icon='tabler-building'
                />
                <Field
                  label='Tanggal lolos'
                  value={formatDate(participantProfile.approvedAt)}
                  icon='tabler-calendar'
                />
                <Field
                  label='Disetujui oleh'
                  value={participantProfile.reviewer}
                  icon='tabler-shield-check'
                />
                <Field
                  label='ID pendaftaran'
                  value={participantProfile.applicantId}
                  icon='tabler-id'
                />
              </Box>
            </DialogContent>
            <DialogActions className='flex justify-between p-4'>
              <Button onClick={() => setParticipantProfile(null)}>Tutup</Button>
              <Button
                variant='contained'
                startIcon={<i className='tabler-edit text-lg' />}
                onClick={() => {
                  const applicant = applicants.find(
                    row => row.id === participantProfile.applicantId
                  )
                  if (applicant) openProfile(applicant, true)
                  setParticipantProfile(null)
                }}
              >
                Edit profil peserta
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  )
}

export default ParticipantsTab
