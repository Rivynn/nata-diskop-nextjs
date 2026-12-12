'use client'

import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Select from '@mui/material/Select'
import Skeleton from '@mui/material/Skeleton'
import Switch from '@mui/material/Switch'
import Tab from '@mui/material/Tab'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import Swal from 'sweetalert2'
import CustomAvatar from '@core/components/mui/Avatar'
import { notify } from '@/libs/toast'
import type { AssignmentCategory, AssignmentSubmissionStatus } from '@/generated/prisma/client'
import type {
  AssignmentCommentDTO,
  AssignmentSubmissionRowDTO,
  ParticipantGlobalScoreMatrixRow,
  TrainingAssignmentDTO,
  TrainingAssignmentsWorkspaceDTO
} from '@/services/training-assignments.service'

type Props = {
  trainingId: string
  readOnly?: boolean
}

const categoryMeta: Record<
  AssignmentCategory,
  {
    label: string
    shortBadge: string
    color: 'primary' | 'info' | 'warning' | 'error'
    icon: string
    stripeColor: string
    cardBg: string
  }
> = {
  FINAL_PROJECT: {
    label: 'Projek Akhir',
    shortBadge: 'PROJEK AKHIR · UTAMA',
    color: 'error',
    icon: 'tabler-rocket',
    stripeColor: 'var(--mui-palette-error-main)',
    cardBg: 'linear-gradient(135deg, rgba(234, 84, 85, 0.05) 0%, rgba(115, 103, 240, 0.03) 100%)'
  },
  PRACTICE: {
    label: 'Praktik',
    shortBadge: 'PRAKTIK KERJA',
    color: 'warning',
    icon: 'tabler-tools',
    stripeColor: 'var(--mui-palette-warning-main)',
    cardBg: 'linear-gradient(135deg, rgba(255, 159, 67, 0.04) 0%, transparent 100%)'
  },
  QUIZ: {
    label: 'Kuis / Latihan',
    shortBadge: 'KUIS',
    color: 'info',
    icon: 'tabler-help-hexagon',
    stripeColor: 'var(--mui-palette-info-main)',
    cardBg: 'transparent'
  },
  SMALL_TASK: {
    label: 'Tugas Biasa',
    shortBadge: 'TUGAS',
    color: 'primary',
    icon: 'tabler-notes',
    stripeColor: 'var(--mui-palette-primary-main)',
    cardBg: 'transparent'
  }
}

const submissionStatusMeta: Record<
  AssignmentSubmissionStatus,
  { label: string; color: 'secondary' | 'info' | 'warning' | 'success' }
> = {
  PENDING: { label: 'Belum Kumpul', color: 'secondary' },
  SUBMITTED: { label: 'Menunggu Nilai', color: 'info' },
  REVISION_REQUESTED: { label: 'Perlu Revisi', color: 'warning' },
  GRADED: { label: 'Sudah Dinilai', color: 'success' }
}

const formatDateTime = (iso?: string | null) => {
  if (!iso) return 'Tanpa tenggat'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(d)
}

const formatBytes = (bytes?: number | null) => {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const isImageFile = (mime?: string | null, url?: string | null) =>
  Boolean(mime?.startsWith('image/')) || /\.(png|jpg|jpeg|webp)(\?|$)/i.test(url || '')

const isPdfFile = (mime?: string | null, url?: string | null) =>
  mime === 'application/pdf' || /\.pdf(\?|$)/i.test(url || '')

const TrainingAssignmentsWorkspace = ({ trainingId, readOnly = false }: Props) => {
  const [data, setData] = useState<TrainingAssignmentsWorkspaceDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [mutating, setMutating] = useState(false)
  const [uploadingFile, setUploadingFile] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [subTab, setSubTab] = useState<'tasks' | 'matrix'>('tasks')
  const [selectedTaskId, setSelectedTaskId] = useState<string>('')
  const [detailTab, setDetailTab] = useState<'submissions' | 'instructions' | 'comments'>('submissions')
  const [subFilter, setSubFilter] = useState<string>('ALL')
  const [subSearch, setSubSearch] = useState('')
  const [matrixSearch, setMatrixSearch] = useState('')

  // Create / Edit Task Dialog
  const [taskDialogOpen, setTaskDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<TrainingAssignmentDTO | null>(null)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDesc, setTaskDesc] = useState('')
  const [taskCategory, setTaskCategory] = useState<AssignmentCategory>('SMALL_TASK')
  const [taskWeight, setTaskWeight] = useState('20')
  const [taskMaxScore, setTaskMaxScore] = useState('100')
  const [taskSessionId, setTaskSessionId] = useState('')
  const [taskDueDate, setTaskDueDate] = useState('')
  const [taskPublished, setTaskPublished] = useState(true)
  const [taskAllowResubmit, setTaskAllowResubmit] = useState(true)
  const [taskAttachment, setTaskAttachment] = useState<{
    url: string
    name: string
    mime: string
    size: number
  } | null>(null)

  // Grade Submission Dialog
  const [gradingRow, setGradingRow] = useState<AssignmentSubmissionRowDTO | null>(null)
  const [gradeScoreInput, setGradeScoreInput] = useState('')
  const [gradeFeedbackInput, setGradeFeedbackInput] = useState('')

  // Global Score (Auto vs Manual) Dialog
  const [globalRow, setGlobalRow] = useState<ParticipantGlobalScoreMatrixRow | null>(null)
  const [useAutoTask, setUseAutoTask] = useState(true)
  const [manualTaskInput, setManualTaskInput] = useState('')
  const [examInput, setExamInput] = useState('')
  const [practiceInput, setPracticeInput] = useState('')
  const [finalSource, setFinalSource] = useState<'AUTO' | 'MANUAL'>('AUTO')
  const [manualFinalInput, setManualFinalInput] = useState('')
  const [manualReasonInput, setManualReasonInput] = useState('')
  const [globalFeedbackInput, setGlobalFeedbackInput] = useState('')

  // File Preview Dialog (Image / PDF)
  const [previewFile, setPreviewFile] = useState<{
    url: string
    name: string
    mime?: string | null
  } | null>(null)

  // Comments State (Class & Private)
  const [classComments, setClassComments] = useState<AssignmentCommentDTO[]>([])
  const [privateComments, setPrivateComments] = useState<AssignmentCommentDTO[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [classCommentInput, setClassCommentInput] = useState('')
  const [privateCommentInput, setPrivateCommentInput] = useState('')
  const [commentSending, setCommentSending] = useState(false)

  const loadWorkspace = useCallback(async () => {
    if (!trainingId) return
    try {
      setLoading(true)
      setError(null)
      const res = await fetch(`/api/trainings/${encodeURIComponent(trainingId)}/assignments`, { cache: 'no-store' })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memuat modul tugas pelatihan.')
      }

      const payload = json.data as TrainingAssignmentsWorkspaceDTO
      setData(payload)
      setSelectedTaskId(prev => (prev && payload.assignments.some(a => a.id === prev) ? prev : ''))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data tugas.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    void loadWorkspace()
  }, [loadWorkspace])

  const canManage = Boolean(data?.permissions.canManage) && !readOnly

  const activeTask = useMemo(() => {
    if (!data?.assignments.length || !selectedTaskId) return null
    return data.assignments.find(a => a.id === selectedTaskId) ?? null
  }, [data, selectedTaskId])

  const sortedAssignments = useMemo(() => {
    if (!data?.assignments.length) return []
    const rank = (cat: AssignmentCategory) =>
      cat === 'FINAL_PROJECT' ? 0 : cat === 'PRACTICE' ? 1 : cat === 'QUIZ' ? 2 : 3
    return [...data.assignments].sort((a, b) => rank(a.category) - rank(b.category))
  }, [data])

  const taskSubmissionsSummary = useMemo(() => {
    if (!data || !activeTask) {
      return { all: 0, submitted: 0, revision: 0, graded: 0, pending: 0 }
    }
    const rows = data.submissions.filter(row => row.assignmentId === activeTask.id)
    return {
      all: rows.length,
      submitted: rows.filter(r => r.status === 'SUBMITTED').length,
      revision: rows.filter(r => r.status === 'REVISION_REQUESTED').length,
      graded: rows.filter(r => r.status === 'GRADED').length,
      pending: rows.filter(r => r.status === 'PENDING').length
    }
  }, [activeTask, data])

  const filteredSubmissions = useMemo(() => {
    if (!data || !activeTask) return []
    const q = subSearch.trim().toLowerCase()
    return data.submissions.filter(row => {
      if (row.assignmentId !== activeTask.id) return false
      if (subFilter !== 'ALL' && row.status !== subFilter) return false
      if (!q) return true
      return [row.fullName, row.participantCode ?? '', row.institution ?? '', row.fileName ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [activeTask, data, subFilter, subSearch])

  const filteredMatrix = useMemo(() => {
    if (!data) return []
    const q = matrixSearch.trim().toLowerCase()
    if (!q) return data.participantsMatrix
    return data.participantsMatrix.filter(row =>
      [row.fullName, row.participantCode ?? '', row.institution ?? ''].join(' ').toLowerCase().includes(q)
    )
  }, [data, matrixSearch])

  const openCreateTask = () => {
    setEditingTask(null)
    setTaskTitle('')
    setTaskDesc('')
    setTaskCategory('SMALL_TASK')
    setTaskWeight(
      data && data.weightSummary.remainingWeight > 0
        ? String(Math.min(50, Math.round(data.weightSummary.remainingWeight)))
        : '20'
    )
    setTaskMaxScore('100')
    setTaskSessionId('')
    setTaskDueDate('')
    setTaskPublished(true)
    setTaskAllowResubmit(true)
    setTaskAttachment(null)
    setTaskDialogOpen(true)
  }

  const openEditTask = (task: TrainingAssignmentDTO) => {
    setEditingTask(task)
    setTaskTitle(task.title)
    setTaskDesc(task.description ?? '')
    setTaskCategory(task.category)
    setTaskWeight(String(task.weightPercent))
    setTaskMaxScore(String(task.maxScore))
    setTaskSessionId(task.sessionId ?? '')
    setTaskDueDate(task.dueDate ? task.dueDate.slice(0, 16) : '')
    setTaskPublished(task.isPublished)
    setTaskAllowResubmit(task.allowResubmit)
    setTaskAttachment(
      task.attachmentUrl
        ? {
            url: task.attachmentUrl,
            name: task.attachmentName || 'Lampiran Tugas',
            mime: task.attachmentMime || 'application/octet-stream',
            size: task.attachmentSize || 0
          }
        : null
    )
    setTaskDialogOpen(true)
  }

  const handleUploadTaskAttachment = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      notify.error('Ukuran berkas lampiran maksimal 5 MB.')
      return
    }

    setUploadingFile(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/assignments/upload', {
        method: 'POST',
        body: formData
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal mengunggah berkas tugas.')
      }
      setTaskAttachment(json.data)
      notify.success('Lampiran tugas berhasil diunggah.')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal mengunggah lampiran.')
    } finally {
      setUploadingFile(false)
    }
  }

  const handleSaveTask = async () => {
    if (!taskTitle.trim()) {
      notify.error('Judul tugas wajib diisi.')
      return
    }

    setMutating(true)
    try {
      const url = editingTask
        ? `/api/trainings/${encodeURIComponent(trainingId)}/assignments/${encodeURIComponent(editingTask.id)}`
        : `/api/trainings/${encodeURIComponent(trainingId)}/assignments`

      const res = await fetch(url, {
        method: editingTask ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: taskTitle.trim(),
          description: taskDesc.trim() || null,
          category: taskCategory,
          weightPercent: Number(taskWeight) || 0,
          maxScore: Number(taskMaxScore) || 100,
          sessionId: taskSessionId || null,
          dueDate: taskDueDate || null,
          attachmentUrl: taskAttachment?.url ?? null,
          attachmentName: taskAttachment?.name ?? null,
          attachmentMime: taskAttachment?.mime ?? null,
          attachmentSize: taskAttachment?.size ?? null,
          isPublished: taskPublished,
          allowResubmit: taskAllowResubmit
        })
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal menyimpan tugas.')
      }

      const nextPayload = json.data as TrainingAssignmentsWorkspaceDTO
      setData(nextPayload)
      if (!editingTask && nextPayload.assignments.length > 0) {
        setSelectedTaskId(nextPayload.assignments[nextPayload.assignments.length - 1].id)
      }
      setTaskDialogOpen(false)
      notify.success(json.message || 'Tugas berhasil disimpan.')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menyimpan tugas.')
    } finally {
      setMutating(false)
    }
  }

  const handleDeleteTask = async (task: TrainingAssignmentDTO) => {
    const confirm = await Swal.fire({
      title: 'Hapus Tugas?',
      html: `Tugas <strong>${task.title}</strong> beserta seluruh pengumpulan peserta pada tugas ini akan dihapus.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#d32f2f'
    })

    if (!confirm.isConfirmed) return

    setMutating(true)
    try {
      const res = await fetch(
        `/api/trainings/${encodeURIComponent(trainingId)}/assignments/${encodeURIComponent(task.id)}`,
        { method: 'DELETE' }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal menghapus tugas.')
      }

      const nextPayload = json.data as TrainingAssignmentsWorkspaceDTO
      setData(nextPayload)
      if (selectedTaskId === task.id) {
        setSelectedTaskId('')
      }
      notify.success('Tugas berhasil dihapus.')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menghapus tugas.')
    } finally {
      setMutating(false)
    }
  }

  const handleRebalanceWeights = async () => {
    setMutating(true)
    try {
      const res = await fetch(`/api/trainings/${encodeURIComponent(trainingId)}/assignments/rebalance`, {
        method: 'POST'
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal membagi bobot tugas.')
      }
      setData(json.data as TrainingAssignmentsWorkspaceDTO)
      notify.success(json.message || 'Bobot seluruh tugas dibagi rata menjadi 100%.')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal membagi bobot.')
    } finally {
      setMutating(false)
    }
  }

  const fetchTaskComments = useCallback(
    async (assignmentId: string, participantId?: string | null) => {
      try {
        setCommentsLoading(true)
        const qs = participantId ? `?participantId=${encodeURIComponent(participantId)}` : ''
        const res = await fetch(
          `/api/trainings/${encodeURIComponent(trainingId)}/assignments/${encodeURIComponent(assignmentId)}/comments${qs}`,
          { cache: 'no-store' }
        )
        const json = await res.json().catch(() => null)
        if (res.ok && json?.success && json?.data) {
          setClassComments(json.data.classComments ?? [])
          setPrivateComments(json.data.privateComments ?? [])
        }
      } finally {
        setCommentsLoading(false)
      }
    },
    [trainingId]
  )

  const openTaskDetail = (
    task: TrainingAssignmentDTO,
    initialDetailTab: 'submissions' | 'instructions' | 'comments' = 'submissions'
  ) => {
    setSelectedTaskId(task.id)
    setDetailTab(initialDetailTab)
    setSubFilter('ALL')
    setSubSearch('')
    setClassCommentInput('')
    void fetchTaskComments(task.id, null)
  }

  const openGradeSubmission = (row: AssignmentSubmissionRowDTO) => {
    setGradingRow(row)
    setGradeScoreInput(row.score !== null ? String(row.score) : '')
    setGradeFeedbackInput(row.feedback ?? '')
    setPrivateCommentInput('')
    if (activeTask) {
      void fetchTaskComments(activeTask.id, row.participantId)
    }
  }

  const handleSendComment = async (scope: 'CLASS' | 'PRIVATE') => {
    if (!activeTask) return
    const text = scope === 'CLASS' ? classCommentInput.trim() : privateCommentInput.trim()
    if (!text) return
    if (scope === 'PRIVATE' && !gradingRow) return

    setCommentSending(true)
    try {
      const res = await fetch(
        `/api/trainings/${encodeURIComponent(trainingId)}/assignments/${encodeURIComponent(activeTask.id)}/comments`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            scope,
            participantId: scope === 'PRIVATE' ? gradingRow?.participantId : null,
            content: text
          })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal mengirim komentar.')
      }

      if (scope === 'CLASS') {
        setClassComments(json.data.classComments ?? [])
        setClassCommentInput('')
      } else {
        setPrivateComments(json.data.privateComments ?? [])
        setPrivateCommentInput('')
      }
      await loadWorkspace()
      notify.success('Komentar terkirim ke notifikasi.')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal mengirim komentar.')
    } finally {
      setCommentSending(false)
    }
  }

  const handleSaveSubmissionGrade = async (targetStatus: AssignmentSubmissionStatus) => {
    if (!gradingRow || !activeTask) return
    if (targetStatus === 'GRADED' && gradeScoreInput.trim() === '') {
      notify.error('Masukkan nilai skor tugas atau pilih Kembalikan untuk Revisi.')
      return
    }
    if (targetStatus === 'REVISION_REQUESTED' && !gradeFeedbackInput.trim()) {
      notify.error('Tuliskan alasan pengembalian tugas agar peserta menerima penjelasan pribadi yang jelas.')
      return
    }

    setMutating(true)
    try {
      const res = await fetch(
        `/api/trainings/${encodeURIComponent(trainingId)}/assignments/${encodeURIComponent(activeTask.id)}/grade`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            participantId: gradingRow.participantId,
            score:
              targetStatus === 'REVISION_REQUESTED' && gradeScoreInput.trim() === ''
                ? null
                : gradeScoreInput.trim() === ''
                  ? null
                  : Number(gradeScoreInput),
            feedback: gradeFeedbackInput.trim() || null,
            status: targetStatus
          })
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal menyimpan nilai tugas.')
      }
      setData(json.data as TrainingAssignmentsWorkspaceDTO)
      setGradingRow(null)
      notify.success(
        targetStatus === 'REVISION_REQUESTED'
          ? 'Tugas dikembalikan ke peserta dengan komentar pribadi & notifikasi.'
          : 'Nilai tugas disimpan & disinkronkan ke Nilai Tugas Global.'
      )
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menyimpan nilai tugas.')
    } finally {
      setMutating(false)
    }
  }

  const openGlobalOverrideModal = (row: ParticipantGlobalScoreMatrixRow) => {
    setGlobalRow(row)
    setUseAutoTask(row.manualTaskScore === null)
    setManualTaskInput(String(row.manualTaskScore ?? row.autoTaskScore ?? 0))
    setExamInput(row.examScore !== null ? String(row.examScore) : '')
    setPracticeInput(row.practiceScore !== null ? String(row.practiceScore) : '')
    setFinalSource(row.finalScoreSource)
    setManualFinalInput(
      row.manualFinalScore !== null
        ? String(row.manualFinalScore)
        : row.finalScore !== null
          ? String(row.finalScore)
          : ''
    )
    setManualReasonInput(row.manualOverrideReason ?? '')
    setGlobalFeedbackInput(row.feedback ?? '')
  }

  const previewAutoGlobalFromModal = useMemo(() => {
    if (!globalRow) return 0
    const taskVal = useAutoTask ? globalRow.autoTaskScore : Number(manualTaskInput) || 0
    const ex = examInput.trim() === '' ? null : Number(examInput) || 0
    const pr = practiceInput.trim() === '' ? null : Number(practiceInput) || 0
    if (ex === null && pr === null) return taskVal ?? 0
    return Number(((taskVal ?? 0) * 0.3 + (ex ?? 0) * 0.3 + (pr ?? 0) * 0.4).toFixed(2))
  }, [examInput, globalRow, manualTaskInput, practiceInput, useAutoTask])

  const handleSaveGlobalScore = async () => {
    if (!globalRow) return
    if (finalSource === 'MANUAL' && manualFinalInput.trim() === '') {
      notify.error('Masukkan Nilai Akhir Manual Pelatih.')
      return
    }

    setMutating(true)
    try {
      const res = await fetch(`/api/trainings/${encodeURIComponent(trainingId)}/assignments/global-score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId: globalRow.participantId,
          useAutoTaskScore: useAutoTask,
          manualTaskScore: useAutoTask ? null : Number(manualTaskInput) || 0,
          examScore: examInput.trim() === '' ? null : Number(examInput) || 0,
          practiceScore: practiceInput.trim() === '' ? null : Number(practiceInput) || 0,
          finalScoreSource: finalSource,
          manualFinalScore: finalSource === 'MANUAL' ? Number(manualFinalInput) || 0 : null,
          manualOverrideReason: finalSource === 'MANUAL' ? manualReasonInput.trim() || null : null,
          feedback: globalFeedbackInput.trim() || null
        })
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memperbarui nilai global peserta.')
      }
      setData(json.data as TrainingAssignmentsWorkspaceDTO)
      setGlobalRow(null)
      notify.success('Penilaian global peserta berhasil diperbarui.')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal memperbarui nilai global.')
    } finally {
      setMutating(false)
    }
  }

  if (loading && !data) {
    return (
      <Box className='flex flex-col gap-4'>
        <Skeleton variant='rounded' height={110} />
        <Skeleton variant='rounded' height={420} />
      </Box>
    )
  }

  if (error && !data) {
    return (
      <Alert
        severity='error'
        action={
          <Button color='inherit' size='small' onClick={() => void loadWorkspace()}>
            Muat Ulang
          </Button>
        }
      >
        {error}
      </Alert>
    )
  }

  if (!data) return null

  const totalSubmissionsExpected = data.assignments.filter(a => a.isPublished).length * data.participantsMatrix.length
  const totalSubmitted = data.assignments.filter(a => a.isPublished).reduce((sum, a) => sum + a.submittedCount, 0)
  const totalGraded = data.assignments.filter(a => a.isPublished).reduce((sum, a) => sum + a.gradedCount, 0)

  return (
    <Box className='flex flex-col gap-5'>
      {mutating && <LinearProgress className='rounded' />}

      {data.permissions.isReadOnly && (
        <Alert severity='info' icon={<i className='tabler-eye text-xl' />}>
          <strong>Mode Pantau Pegawai (Read-Only):</strong> Anda dapat melihat seluruh daftar tugas, berkas pengumpulan
          peserta, serta perbandingan <em>Nilai Otomatis dari Tugas</em> dan <em>Nilai Akhir Manual Pelatih</em>.
          Pembuatan tugas &amp; input nilai dikelola oleh Pelatih atau Admin.
        </Alert>
      )}

      {/* Header & Weight Overview */}
      <Card variant='outlined' className='rounded-2xl'>
        <CardContent className='flex flex-col gap-4 p-5'>
          <Box className='flex flex-wrap items-start justify-between gap-4'>
            <div>
              <div className='flex flex-wrap items-center gap-2'>
                <Typography variant='h5' className='font-bold'>
                  Tugas Pelatihan &amp; Penilaian Berbobot
                </Typography>
                <Chip
                  size='small'
                  variant='tonal'
                  color={data.weightSummary.isBalanced100 ? 'success' : 'warning'}
                  label={`Total Bobot Tugas: ${data.weightSummary.totalPublishedWeight}% / 100%`}
                />
              </div>
              <Typography variant='body2' color='text.secondary' className='mt-1'>
                Bobot persentase masing-masing tugas (misal Projek Akhir 50%) menentukan Nilai Komponen Tugas, lalu
                masuk ke penilaian global pelatihan (KKM {data.training.passingScore}).
              </Typography>
            </div>

            {canManage && (
              <Box className='flex flex-wrap items-center gap-2'>
                {data.assignments.filter(a => a.isPublished).length > 1 && (
                  <Button
                    variant='tonal'
                    color='secondary'
                    size='small'
                    disabled={mutating}
                    startIcon={<i className='tabler-scale' />}
                    onClick={() => void handleRebalanceWeights()}
                  >
                    Bagi Bobot Rata (100%)
                  </Button>
                )}
                <Button
                  variant='contained'
                  color='primary'
                  startIcon={<i className='tabler-plus' />}
                  onClick={openCreateTask}
                >
                  Buat Tugas Baru
                </Button>
              </Box>
            )}
          </Box>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Box className='rounded-xl border border-divider p-3.5'>
                <Typography variant='caption' color='text.secondary'>
                  Total Tugas Aktif
                </Typography>
                <Typography variant='h5' className='mt-1 font-bold'>
                  {data.weightSummary.publishedCount}{' '}
                  {data.weightSummary.draftCount > 0 && (
                    <Typography component='span' variant='caption' color='text.secondary'>
                      (+{data.weightSummary.draftCount} draft)
                    </Typography>
                  )}
                </Typography>
              </Box>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Box className='rounded-xl border border-divider p-3.5'>
                <Typography variant='caption' color='text.secondary'>
                  Total Bobot Tugas
                </Typography>
                <Box className='mt-1 flex items-center justify-between gap-2'>
                  <Typography
                    variant='h5'
                    className='font-bold'
                    color={data.weightSummary.isBalanced100 ? 'success.main' : 'warning.main'}
                  >
                    {data.weightSummary.totalPublishedWeight}%
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    {data.weightSummary.isBalanced100
                      ? 'Pas 100%'
                      : data.weightSummary.remainingWeight > 0
                        ? `Kurang ${data.weightSummary.remainingWeight}%`
                        : `Lebih ${Math.abs(data.weightSummary.remainingWeight)}%`}
                  </Typography>
                </Box>
                <LinearProgress
                  variant='determinate'
                  value={Math.min(100, data.weightSummary.totalPublishedWeight)}
                  color={data.weightSummary.isBalanced100 ? 'success' : 'warning'}
                  className='mt-2 rounded'
                />
              </Box>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Box className='rounded-xl border border-divider p-3.5'>
                <Typography variant='caption' color='text.secondary'>
                  Pengumpulan Masuk
                </Typography>
                <Typography variant='h5' className='mt-1 font-bold'>
                  {totalSubmitted}{' '}
                  <Typography component='span' variant='caption' color='text.secondary'>
                    / {totalSubmissionsExpected || 0}
                  </Typography>
                </Typography>
              </Box>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Box className='rounded-xl border border-divider p-3.5'>
                <Typography variant='caption' color='text.secondary'>
                  Sudah Dinilai Pelatih
                </Typography>
                <Typography variant='h5' className='mt-1 font-bold' color='primary.main'>
                  {totalGraded}{' '}
                  <Typography component='span' variant='caption' color='text.secondary'>
                    / {totalSubmitted || 0} terkumpul
                  </Typography>
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Sub Tabs */}
      <Card variant='outlined' className='rounded-2xl'>
        <Box className='border-b px-4 pt-2'>
          <Tabs value={subTab} onChange={(_, v) => setSubTab(v)}>
            <Tab
              value='tasks'
              icon={<i className='tabler-checklist text-lg' />}
              iconPosition='start'
              label={`Daftar Tugas & Pengumpulan (${data.assignments.length})`}
            />
            <Tab
              value='matrix'
              icon={<i className='tabler-table-options text-lg' />}
              iconPosition='start'
              label='Rekap Nilai Tugas vs Manual Pelatih'
            />
          </Tabs>
        </Box>

        {subTab === 'tasks' && (
          <CardContent className='p-5'>
            {data.assignments.length === 0 ? (
              <Box className='flex flex-col items-center gap-3 rounded-xl border border-dashed border-divider py-14 text-center'>
                <Box className='flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary'>
                  <i className='tabler-clipboard-plus text-3xl' />
                </Box>
                <Typography variant='h6' className='font-semibold'>
                  Belum Ada Tugas Pelatihan
                </Typography>
                <Typography variant='body2' color='text.secondary' className='max-w-md'>
                  Tambahkan tugas harian, kuis, atau projek akhir lengkap dengan bobot persentase masing-masing. Nilai
                  tugas otomatis terakumulasi ke penilaian global.
                </Typography>
                {canManage && (
                  <Button variant='contained' startIcon={<i className='tabler-plus' />} onClick={openCreateTask}>
                    Buat Tugas Pertama
                  </Button>
                )}
              </Box>
            ) : !activeTask ? (
              /* LEVEL 1: Full-Width Clean Task Selector (Master List) */
              <Box className='flex flex-col gap-3.5'>
                <div className='flex flex-wrap items-center justify-between gap-2 pb-1'>
                  <Typography variant='body2' color='text.secondary'>
                    Pilih salah satu tugas di bawah untuk melihat instruksi, diskusi kelas, serta memeriksa &amp;
                    menilai pengumpulan peserta secara leluasa.
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    Klik kartu tugas untuk masuk ke detail
                  </Typography>
                </div>

                {sortedAssignments.map(task => {
                  const cat = categoryMeta[task.category]
                  const waitingReview = Math.max(0, task.submittedCount - task.gradedCount - task.revisionCount)

                  return (
                    <Card
                      key={task.id}
                      variant='outlined'
                      className='overflow-hidden rounded-xl transition-all hover:shadow-md'
                      sx={{
                        borderLeftWidth: '5px',
                        borderLeftColor: cat.stripeColor,
                        background: cat.cardBg
                      }}
                    >
                      <Box className='flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 sm:p-5'>
                        <CardActionArea
                          onClick={() => openTaskDetail(task, 'submissions')}
                          className='rounded-lg p-1 -m-1 flex-1 min-w-0'
                        >
                          <div className='flex items-start gap-3.5'>
                            <CustomAvatar
                              variant='rounded'
                              skin={task.category === 'FINAL_PROJECT' ? 'filled' : 'light'}
                              color={cat.color}
                              size={46}
                              className='shrink-0 mt-0.5'
                            >
                              <i className={`${cat.icon} text-xl`} />
                            </CustomAvatar>

                            <div className='min-w-0 flex-1'>
                              <div className='flex flex-wrap items-center gap-2 mb-1.5'>
                                <Chip
                                  size='small'
                                  variant={task.category === 'FINAL_PROJECT' ? 'filled' : 'tonal'}
                                  color={cat.color}
                                  label={cat.shortBadge}
                                  sx={{ fontWeight: 700 }}
                                />
                                <Chip
                                  size='small'
                                  variant='outlined'
                                  color={task.category === 'FINAL_PROJECT' ? 'error' : 'primary'}
                                  label={`Bobot ${task.weightPercent}%`}
                                  sx={{ fontWeight: 600 }}
                                />
                                {!task.isPublished && (
                                  <Chip size='small' color='warning' label='Draft (Belum Terbit)' />
                                )}
                                {waitingReview > 0 && (
                                  <Chip
                                    size='small'
                                    color='info'
                                    variant='tonal'
                                    icon={<i className='tabler-clock-hour-4 text-xs' />}
                                    label={`${waitingReview} Menunggu Periksa`}
                                  />
                                )}
                                {task.revisionCount > 0 && (
                                  <Chip
                                    size='small'
                                    color='warning'
                                    variant='tonal'
                                    label={`${task.revisionCount} Perlu Revisi`}
                                  />
                                )}
                              </div>

                              <Typography
                                variant={task.category === 'FINAL_PROJECT' ? 'h6' : 'subtitle1'}
                                className='font-bold text-textPrimary leading-snug'
                              >
                                {task.title}
                              </Typography>

                              <div className='mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1'>
                                {task.sessionTitle && (
                                  <Typography variant='caption' color='primary' className='font-medium'>
                                    {task.sessionTitle}
                                  </Typography>
                                )}
                                <Typography variant='caption' color='text.secondary'>
                                  Tenggat: {formatDateTime(task.dueDate)}
                                </Typography>
                                <Typography variant='caption' color='text.secondary'>
                                  Kumpul:{' '}
                                  <strong>
                                    {task.submittedCount}/{task.totalParticipants}
                                  </strong>
                                </Typography>
                                <Typography variant='caption' color='success.main' className='font-semibold'>
                                  Dinilai: {task.gradedCount}/{task.totalParticipants}
                                </Typography>
                                {task.classCommentsCount > 0 && (
                                  <Typography variant='caption' color='info.main' className='font-medium'>
                                    💬 {task.classCommentsCount} Komentar Kelas
                                  </Typography>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardActionArea>

                        <div className='flex items-center justify-end gap-1.5 shrink-0 border-t md:border-t-0 border-divider pt-3 md:pt-0'>
                          {canManage && (
                            <>
                              <Tooltip title='Edit Tugas'>
                                <IconButton size='small' onClick={() => openEditTask(task)}>
                                  <i className='tabler-edit text-lg' />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title='Hapus Tugas'>
                                <IconButton size='small' color='error' onClick={() => void handleDeleteTask(task)}>
                                  <i className='tabler-trash text-lg' />
                                </IconButton>
                              </Tooltip>
                            </>
                          )}
                          <Button
                            size='small'
                            variant='tonal'
                            color={task.category === 'FINAL_PROJECT' ? 'error' : 'primary'}
                            endIcon={<i className='tabler-arrow-right' />}
                            onClick={() => openTaskDetail(task, 'submissions')}
                          >
                            Buka Detail &amp; Periksa
                          </Button>
                        </div>
                      </Box>
                    </Card>
                  )
                })}
              </Box>
            ) : (
              /* LEVEL 2: Spacious Full-Width Task Detail & Grading View */
              <Box className='flex flex-col gap-5'>
                {/* Detail Top Bar: Back + Quick Switch + Actions */}
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <div className='flex flex-wrap items-center gap-2.5'>
                    <Button
                      variant='tonal'
                      color='secondary'
                      size='small'
                      startIcon={<i className='tabler-arrow-left' />}
                      onClick={() => setSelectedTaskId('')}
                    >
                      Kembali ke Daftar Tugas
                    </Button>

                    {sortedAssignments.length > 1 && (
                      <Select
                        size='small'
                        value={activeTask.id}
                        onChange={e => {
                          const found = sortedAssignments.find(a => a.id === e.target.value)
                          if (found) openTaskDetail(found, detailTab)
                        }}
                        sx={{ minWidth: 240, maxWidth: 360 }}
                      >
                        {sortedAssignments.map(a => (
                          <MenuItem key={a.id} value={a.id}>
                            {a.title} ({a.weightPercent}%)
                          </MenuItem>
                        ))}
                      </Select>
                    )}
                  </div>

                  {canManage && (
                    <div className='flex items-center gap-2'>
                      <Button
                        size='small'
                        variant='outlined'
                        startIcon={<i className='tabler-edit' />}
                        onClick={() => openEditTask(activeTask)}
                      >
                        Edit Tugas
                      </Button>
                      <Button
                        size='small'
                        variant='tonal'
                        color='error'
                        startIcon={<i className='tabler-trash' />}
                        onClick={() => void handleDeleteTask(activeTask)}
                      >
                        Hapus
                      </Button>
                    </div>
                  )}
                </div>

                {/* Task Detail Hero Header */}
                <Box
                  className='rounded-2xl border border-divider p-5'
                  sx={{ background: categoryMeta[activeTask.category].cardBg }}
                >
                  <div className='flex flex-wrap items-start justify-between gap-4'>
                    <div className='flex items-start gap-3.5 min-w-0 flex-1'>
                      <CustomAvatar
                        variant='rounded'
                        skin={activeTask.category === 'FINAL_PROJECT' ? 'filled' : 'light'}
                        color={categoryMeta[activeTask.category].color}
                        size={50}
                        className='shrink-0'
                      >
                        <i className={`${categoryMeta[activeTask.category].icon} text-2xl`} />
                      </CustomAvatar>
                      <div className='min-w-0 flex-1'>
                        <div className='flex flex-wrap items-center gap-2 mb-1.5'>
                          <Chip
                            size='small'
                            variant={activeTask.category === 'FINAL_PROJECT' ? 'filled' : 'tonal'}
                            color={categoryMeta[activeTask.category].color}
                            label={categoryMeta[activeTask.category].shortBadge}
                            sx={{ fontWeight: 700 }}
                          />
                          <Chip
                            size='small'
                            variant='outlined'
                            color='primary'
                            label={`Bobot ${activeTask.weightPercent}%`}
                            sx={{ fontWeight: 600 }}
                          />
                          {!activeTask.isPublished && <Chip size='small' color='warning' label='Draft' />}
                        </div>
                        <Typography variant='h5' className='font-bold leading-snug'>
                          {activeTask.title}
                        </Typography>
                        <Typography variant='caption' color='text.secondary' className='mt-1 block'>
                          {activeTask.sessionTitle ? `${activeTask.sessionTitle} • ` : ''}
                          Skor Maks: {activeTask.maxScore} • Tenggat: {formatDateTime(activeTask.dueDate)}
                        </Typography>
                      </div>
                    </div>

                    <div className='flex flex-wrap items-center gap-2 shrink-0'>
                      <Chip
                        size='small'
                        variant='tonal'
                        color='info'
                        label={`Menunggu Periksa: ${taskSubmissionsSummary.submitted}`}
                      />
                      <Chip
                        size='small'
                        variant='tonal'
                        color='success'
                        label={`Dinilai: ${taskSubmissionsSummary.graded}/${taskSubmissionsSummary.all}`}
                      />
                    </div>
                  </div>
                </Box>

                {/* Inner Tabs: Submissions vs Instructions vs Class Comments */}
                <Box className='border-b border-divider'>
                  <Tabs
                    value={detailTab}
                    onChange={(_, v) => setDetailTab(v)}
                    variant='scrollable'
                    scrollButtons='auto'
                  >
                    <Tab
                      value='submissions'
                      icon={<i className='tabler-users-group text-lg' />}
                      iconPosition='start'
                      label={`Periksa Pengumpulan (${activeTask.submittedCount}/${activeTask.totalParticipants})`}
                    />
                    <Tab
                      value='instructions'
                      icon={<i className='tabler-file-description text-lg' />}
                      iconPosition='start'
                      label='Instruksi & Lampiran'
                    />
                    <Tab
                      value='comments'
                      icon={<i className='tabler-messages text-lg' />}
                      iconPosition='start'
                      label={`Komentar Kelas (${classComments.length || activeTask.classCommentsCount})`}
                    />
                  </Tabs>
                </Box>

                {detailTab === 'submissions' && (
                  <Box className='flex flex-col gap-4'>
                    {/* Search + Quick Status Pills */}
                    <div className='flex flex-col lg:flex-row lg:items-center justify-between gap-3'>
                      <div className='flex flex-wrap items-center gap-1.5'>
                        <Chip
                          clickable
                          size='small'
                          color={subFilter === 'ALL' ? 'primary' : 'default'}
                          variant={subFilter === 'ALL' ? 'filled' : 'tonal'}
                          label={`Semua (${taskSubmissionsSummary.all})`}
                          onClick={() => setSubFilter('ALL')}
                        />
                        <Chip
                          clickable
                          size='small'
                          color={subFilter === 'SUBMITTED' ? 'info' : 'default'}
                          variant={subFilter === 'SUBMITTED' ? 'filled' : 'tonal'}
                          label={`Menunggu Nilai (${taskSubmissionsSummary.submitted})`}
                          onClick={() => setSubFilter('SUBMITTED')}
                        />
                        <Chip
                          clickable
                          size='small'
                          color={subFilter === 'REVISION_REQUESTED' ? 'warning' : 'default'}
                          variant={subFilter === 'REVISION_REQUESTED' ? 'filled' : 'tonal'}
                          label={`Perlu Revisi (${taskSubmissionsSummary.revision})`}
                          onClick={() => setSubFilter('REVISION_REQUESTED')}
                        />
                        <Chip
                          clickable
                          size='small'
                          color={subFilter === 'GRADED' ? 'success' : 'default'}
                          variant={subFilter === 'GRADED' ? 'filled' : 'tonal'}
                          label={`Sudah Dinilai (${taskSubmissionsSummary.graded})`}
                          onClick={() => setSubFilter('GRADED')}
                        />
                        <Chip
                          clickable
                          size='small'
                          color={subFilter === 'PENDING' ? 'secondary' : 'default'}
                          variant={subFilter === 'PENDING' ? 'filled' : 'tonal'}
                          label={`Belum Kumpul (${taskSubmissionsSummary.pending})`}
                          onClick={() => setSubFilter('PENDING')}
                        />
                      </div>

                      <TextField
                        size='small'
                        placeholder='Cari nama peserta atau berkas...'
                        value={subSearch}
                        onChange={e => setSubSearch(e.target.value)}
                        sx={{ minWidth: { xs: '100%', lg: 280 } }}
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
                    </div>

                    {/* Full-Width Readable Submission Grading Table */}
                    <TableContainer className='rounded-xl border border-divider'>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>Peserta</TableCell>
                            <TableCell>Berkas &amp; Catatan Jawaban</TableCell>
                            <TableCell>Status Pengumpulan</TableCell>
                            <TableCell align='center'>Nilai</TableCell>
                            <TableCell align='right'>Aksi</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {filteredSubmissions.map(row => {
                            const st = submissionStatusMeta[row.status]
                            return (
                              <TableRow key={`${row.assignmentId}-${row.participantId}`} hover>
                                <TableCell>
                                  <Box className='flex items-center gap-3 min-w-[210px]'>
                                    <Avatar
                                      src={row.avatarUrl || undefined}
                                      alt={row.fullName}
                                      sx={{ width: 38, height: 38 }}
                                    >
                                      {row.fullName.charAt(0)}
                                    </Avatar>
                                    <Box className='min-w-0'>
                                      <Typography variant='body2' className='font-bold truncate'>
                                        {row.fullName}
                                      </Typography>
                                      <Typography variant='caption' color='text.secondary' className='block truncate'>
                                        {row.participantCode || row.institution || '-'}
                                      </Typography>
                                    </Box>
                                  </Box>
                                </TableCell>

                                <TableCell>
                                  <Box className='max-w-md'>
                                    {row.fileUrl ? (
                                      <Box className='flex flex-col items-start gap-1.5'>
                                        <Button
                                          size='small'
                                          variant='tonal'
                                          color='primary'
                                          startIcon={
                                            <i
                                              className={
                                                isImageFile(row.fileMime, row.fileUrl)
                                                  ? 'tabler-photo'
                                                  : 'tabler-file-text'
                                              }
                                            />
                                          }
                                          onClick={() =>
                                            setPreviewFile({
                                              url: row.fileUrl!,
                                              name: row.fileName || 'Berkas Peserta',
                                              mime: row.fileMime
                                            })
                                          }
                                        >
                                          {row.fileName || 'Lihat Berkas'}
                                        </Button>
                                        {row.notes && (
                                          <Typography variant='caption' color='text.secondary' className='line-clamp-2'>
                                            {row.notes}
                                          </Typography>
                                        )}
                                      </Box>
                                    ) : row.notes ? (
                                      <Typography variant='body2' color='text.secondary' className='line-clamp-2'>
                                        {row.notes}
                                      </Typography>
                                    ) : (
                                      <Typography variant='caption' color='text.disabled'>
                                        Belum ada berkas / jawaban
                                      </Typography>
                                    )}
                                  </Box>
                                </TableCell>

                                <TableCell>
                                  <div className='flex flex-col items-start gap-1'>
                                    <Chip size='small' variant='tonal' color={st.color} label={st.label} />
                                    {row.submittedAt && (
                                      <Typography variant='caption' color='text.secondary'>
                                        {formatDateTime(row.submittedAt)}
                                      </Typography>
                                    )}
                                  </div>
                                </TableCell>

                                <TableCell align='center'>
                                  {row.score !== null ? (
                                    <Chip
                                      size='small'
                                      color='success'
                                      label={`${row.score} / ${activeTask.maxScore}`}
                                      sx={{ fontWeight: 700 }}
                                    />
                                  ) : (
                                    <Typography variant='caption' color='text.disabled'>
                                      —
                                    </Typography>
                                  )}
                                </TableCell>

                                <TableCell align='right'>
                                  <div className='flex items-center justify-end gap-2'>
                                    {row.privateCommentsCount > 0 && (
                                      <Tooltip title={`${row.privateCommentsCount} komentar pribadi`}>
                                        <Chip
                                          size='small'
                                          variant='tonal'
                                          color='warning'
                                          icon={<i className='tabler-message-circle text-xs' />}
                                          label={row.privateCommentsCount}
                                        />
                                      </Tooltip>
                                    )}
                                    {canManage ? (
                                      <Button
                                        size='small'
                                        variant={row.score !== null ? 'outlined' : 'contained'}
                                        startIcon={
                                          <i className={row.score !== null ? 'tabler-edit' : 'tabler-checkup-list'} />
                                        }
                                        onClick={() => openGradeSubmission(row)}
                                      >
                                        {row.score !== null ? 'Kelola Nilai' : 'Periksa'}
                                      </Button>
                                    ) : (
                                      <Button size='small' variant='tonal' onClick={() => openGradeSubmission(row)}>
                                        Lihat Detail
                                      </Button>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            )
                          })}

                          {filteredSubmissions.length === 0 && (
                            <TableRow>
                              <TableCell colSpan={5} align='center' className='py-10'>
                                <Typography variant='body2' color='text.secondary'>
                                  Tidak ada peserta yang sesuai dengan filter ini.
                                </Typography>
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}

                {detailTab === 'instructions' && (
                  <Box className='flex flex-col gap-4 rounded-xl border border-divider p-5'>
                    <div>
                      <Typography variant='subtitle2' className='font-bold mb-2'>
                        Deskripsi &amp; Instruksi Tugas
                      </Typography>
                      {activeTask.description ? (
                        <Typography
                          variant='body1'
                          color='text.secondary'
                          className='whitespace-pre-line leading-relaxed'
                        >
                          {activeTask.description}
                        </Typography>
                      ) : (
                        <Typography variant='body2' color='text.disabled'>
                          Tidak ada deskripsi tambahan.
                        </Typography>
                      )}
                    </div>

                    {activeTask.attachmentUrl && (
                      <>
                        <Divider />
                        <div>
                          <Typography variant='subtitle2' className='font-bold mb-2.5'>
                            Lampiran Materi / Panduan Soal
                          </Typography>
                          <Box className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-divider bg-actionHover/40 p-3.5'>
                            <div className='flex items-center gap-3 min-w-0'>
                              <CustomAvatar variant='rounded' skin='light' color='info' size={40}>
                                <i className='tabler-paperclip text-lg' />
                              </CustomAvatar>
                              <div className='min-w-0'>
                                <Typography variant='body2' className='font-semibold truncate'>
                                  {activeTask.attachmentName || 'Lampiran Tugas'}
                                </Typography>
                                <Typography variant='caption' color='text.secondary'>
                                  {formatBytes(activeTask.attachmentSize)}
                                </Typography>
                              </div>
                            </div>
                            <Button
                              size='small'
                              variant='tonal'
                              color='primary'
                              startIcon={<i className='tabler-eye' />}
                              onClick={() =>
                                setPreviewFile({
                                  url: activeTask.attachmentUrl!,
                                  name: activeTask.attachmentName || 'Lampiran Soal',
                                  mime: activeTask.attachmentMime
                                })
                              }
                            >
                              Buka Pratinjau
                            </Button>
                          </Box>
                        </div>
                      </>
                    )}
                  </Box>
                )}

                {detailTab === 'comments' && (
                  <Box className='flex flex-col gap-4 rounded-xl border border-divider p-5'>
                    <div className='flex items-center justify-between gap-2'>
                      <Typography variant='subtitle1' className='font-bold flex items-center gap-2'>
                        <i className='tabler-messages text-xl text-primary' />
                        Diskusi &amp; Komentar Kelas
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        Terlihat oleh seluruh peserta yang mengikuti pelatihan ini
                      </Typography>
                    </div>

                    {commentsLoading ? (
                      <Skeleton variant='rounded' height={100} />
                    ) : classComments.length === 0 ? (
                      <Box className='rounded-xl bg-actionHover/50 px-4 py-8 text-center'>
                        <Typography variant='body2' color='text.secondary'>
                          Belum ada komentar kelas pada tugas ini.
                        </Typography>
                      </Box>
                    ) : (
                      <Box className='flex flex-col gap-3 max-h-96 overflow-y-auto pr-1'>
                        {classComments.map(c => (
                          <Box key={c.id} className='flex items-start gap-3'>
                            <Avatar src={c.author.avatarUrl || undefined} sx={{ width: 32, height: 32 }}>
                              {c.author.fullName.charAt(0)}
                            </Avatar>
                            <Box className='min-w-0 flex-1 rounded-xl border border-divider bg-actionHover/30 px-3.5 py-2.5'>
                              <div className='flex items-center justify-between gap-2 mb-1'>
                                <div className='flex items-center gap-2'>
                                  <Typography variant='body2' className='font-bold'>
                                    {c.author.fullName}
                                  </Typography>
                                  <Chip
                                    size='small'
                                    variant='tonal'
                                    color={
                                      c.author.roleLabel === 'Pelatih' || c.author.roleLabel === 'Admin'
                                        ? 'primary'
                                        : 'secondary'
                                    }
                                    label={c.author.roleLabel}
                                  />
                                </div>
                                <Typography variant='caption' color='text.disabled'>
                                  {formatDateTime(c.createdAt)}
                                </Typography>
                              </div>
                              <Typography variant='body2' className='whitespace-pre-line'>
                                {c.content}
                              </Typography>
                            </Box>
                          </Box>
                        ))}
                      </Box>
                    )}

                    {canManage && (
                      <div className='flex items-center gap-2 pt-2'>
                        <TextField
                          fullWidth
                          size='small'
                          placeholder='Tulis komentar atau balasan untuk kelas...'
                          value={classCommentInput}
                          onChange={e => setClassCommentInput(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault()
                              void handleSendComment('CLASS')
                            }
                          }}
                        />
                        <Button
                          variant='contained'
                          disabled={commentSending || !classCommentInput.trim()}
                          startIcon={<i className='tabler-send' />}
                          onClick={() => void handleSendComment('CLASS')}
                        >
                          Kirim
                        </Button>
                      </div>
                    )}
                  </Box>
                )}
              </Box>
            )}
          </CardContent>
        )}

        {subTab === 'matrix' && (
          <CardContent className='flex flex-col gap-4 p-5'>
            <Box className='flex flex-wrap items-center justify-between gap-3'>
              <Box>
                <Typography variant='subtitle1' className='font-bold'>
                  Rekapitulasi Nilai Tugas vs Nilai Akhir Manual Pelatih
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Nilai Tugas Otomatis dihitung dari akumulasi bobot seluruh tugas terpublikasi. Pelatih/Admin tetap
                  dapat memberi atau mengedit Nilai Akhir Manual secara terpisah.
                </Typography>
              </Box>
              <TextField
                size='small'
                placeholder='Cari nama peserta...'
                value={matrixSearch}
                onChange={e => setMatrixSearch(e.target.value)}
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
            </Box>

            <TableContainer className='rounded-xl border border-divider'>
              <Table size='small' sx={{ minWidth: 920 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Peserta</TableCell>
                    {data.assignments
                      .filter(a => a.isPublished)
                      .map(a => (
                        <TableCell key={a.id} align='center'>
                          <Typography variant='caption' className='font-bold block max-w-[110px] truncate'>
                            {a.title}
                          </Typography>
                          <Typography variant='caption' color='primary'>
                            Bobot {a.weightPercent}%
                          </Typography>
                        </TableCell>
                      ))}
                    <TableCell align='center'>
                      <strong>Nilai Tugas (Auto)</strong>
                    </TableCell>
                    <TableCell align='center'>Ujian / Praktik</TableCell>
                    <TableCell align='center'>
                      <strong>Nilai Akhir Dipakai</strong>
                    </TableCell>
                    <TableCell align='right'>Aksi</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredMatrix.map(row => (
                    <TableRow key={row.participantId} hover>
                      <TableCell>
                        <Box className='flex items-center gap-2.5 min-w-[190px]'>
                          <Avatar src={row.avatarUrl || undefined} sx={{ width: 34, height: 34 }}>
                            {row.fullName.charAt(0)}
                          </Avatar>
                          <Box className='min-w-0'>
                            <Typography variant='body2' className='font-semibold truncate'>
                              {row.fullName}
                            </Typography>
                            <Typography variant='caption' color='text.secondary' className='block truncate'>
                              {row.participantCode || row.institution || '-'}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>

                      {data.assignments
                        .filter(a => a.isPublished)
                        .map(a => {
                          const sub = row.submissionsByAssignment[a.id]
                          return (
                            <TableCell key={a.id} align='center'>
                              {sub?.score !== null && sub?.score !== undefined ? (
                                <div>
                                  <Typography variant='body2' className='font-semibold'>
                                    {sub.score}
                                  </Typography>
                                  <Typography variant='caption' color='text.secondary'>
                                    +{sub.weightedContribution}
                                  </Typography>
                                </div>
                              ) : (
                                <Chip
                                  size='small'
                                  variant='tonal'
                                  color={submissionStatusMeta[sub?.status ?? 'PENDING'].color}
                                  label={sub?.status === 'SUBMITTED' ? 'Terkumpul' : '—'}
                                />
                              )}
                            </TableCell>
                          )
                        })}

                      <TableCell align='center'>
                        <Box className='flex flex-col items-center gap-1'>
                          <Chip
                            size='small'
                            variant='tonal'
                            color='primary'
                            label={row.autoTaskScore !== null ? row.autoTaskScore : '—'}
                            sx={{ fontWeight: 700 }}
                          />
                          {row.manualTaskScore !== null && (
                            <Typography variant='caption' color='warning.main'>
                              Manual Tugas: {row.manualTaskScore}
                            </Typography>
                          )}
                        </Box>
                      </TableCell>

                      <TableCell align='center'>
                        <Typography variant='caption' color='text.secondary'>
                          Ujian: <strong>{row.examScore ?? '-'}</strong>
                        </Typography>
                        <Typography variant='caption' color='text.secondary' className='block'>
                          Praktik: <strong>{row.practiceScore ?? '-'}</strong>
                        </Typography>
                      </TableCell>

                      <TableCell align='center'>
                        <Box className='flex flex-col items-center gap-1'>
                          <Typography variant='subtitle2' className='font-bold'>
                            {row.finalScore ?? '—'} {row.gradeLabel ? `(${row.gradeLabel})` : ''}
                          </Typography>
                          <Chip
                            size='small'
                            variant='tonal'
                            color={row.finalScoreSource === 'MANUAL' ? 'warning' : 'success'}
                            label={row.finalScoreSource === 'MANUAL' ? 'Manual Pelatih' : 'Dari Tugas / Auto'}
                          />
                          {row.finalScoreSource === 'MANUAL' && row.computedFinalScore !== null && (
                            <Typography variant='caption' color='text.secondary'>
                              Sistem: {row.computedFinalScore}
                            </Typography>
                          )}
                        </Box>
                      </TableCell>

                      <TableCell align='right'>
                        {canManage ? (
                          <Button
                            size='small'
                            variant='tonal'
                            color='primary'
                            onClick={() => openGlobalOverrideModal(row)}
                          >
                            Atur Nilai
                          </Button>
                        ) : (
                          <Typography variant='caption' color='text.disabled'>
                            Lihat
                          </Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        )}
      </Card>

      {/* Dialog Buat / Edit Tugas */}
      <Dialog open={taskDialogOpen} onClose={() => !mutating && setTaskDialogOpen(false)} maxWidth='sm' fullWidth>
        <DialogTitle component='div' className='font-bold'>
          <Typography component='h2' variant='h6' className='font-bold'>
            {editingTask ? 'Edit Tugas Pelatihan' : 'Buat Tugas Pelatihan Baru'}
          </Typography>
        </DialogTitle>
        <DialogContent dividers className='flex flex-col gap-4 py-4'>
          <TextField
            fullWidth
            size='small'
            label='Judul Tugas'
            placeholder='Contoh: Tugas 1 - Riset Pasar UMKM / Projek Akhir'
            value={taskTitle}
            onChange={e => setTaskTitle(e.target.value)}
          />

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Select
                fullWidth
                size='small'
                value={taskCategory}
                onChange={e => setTaskCategory(e.target.value as AssignmentCategory)}
              >
                <MenuItem value='SMALL_TASK'>Tugas Kecil / Harian</MenuItem>
                <MenuItem value='QUIZ'>Kuis / Evaluasi</MenuItem>
                <MenuItem value='PRACTICE'>Praktik Lapangan</MenuItem>
                <MenuItem value='FINAL_PROJECT'>Projek Akhir / Tugas Besar</MenuItem>
              </Select>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Select
                fullWidth
                size='small'
                displayEmpty
                value={taskSessionId}
                onChange={e => setTaskSessionId(e.target.value)}
              >
                <MenuItem value=''>Tugas Umum Kelas (Semua Sesi)</MenuItem>
                {data.sessions.map(s => (
                  <MenuItem key={s.id} value={s.id}>
                    Sesi {s.sessionNumber}: {s.title}
                  </MenuItem>
                ))}
              </Select>
            </Grid>
          </Grid>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size='small'
                type='number'
                label='Bobot di Komponen Tugas (%)'
                helperText='Contoh: Projek Akhir = 50% dari nilai tugas'
                value={taskWeight}
                onChange={e => setTaskWeight(e.target.value)}
                slotProps={{ htmlInput: { min: 0, max: 100, step: 0.5 } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size='small'
                type='number'
                label='Skor Maksimal'
                value={taskMaxScore}
                onChange={e => setTaskMaxScore(e.target.value)}
                slotProps={{ htmlInput: { min: 10, max: 100 } }}
              />
            </Grid>
          </Grid>

          <TextField
            fullWidth
            size='small'
            type='datetime-local'
            label='Tenggat Pengumpulan (Opsional)'
            slotProps={{ inputLabel: { shrink: true } }}
            value={taskDueDate}
            onChange={e => setTaskDueDate(e.target.value)}
          />

          <TextField
            fullWidth
            multiline
            rows={3}
            size='small'
            label='Instruksi & Ketentuan Pengerjaan'
            value={taskDesc}
            onChange={e => setTaskDesc(e.target.value)}
          />

          <Box className='rounded-xl border border-dashed border-divider p-3.5'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div>
                <Typography variant='body2' className='font-semibold'>
                  Lampiran Soal / Panduan (Opsional)
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Mendukung Gambar (JPG/PNG/WEBP) &amp; PDF/Dokumen • Maksimal 5 MB
                </Typography>
              </div>
              <Button
                component='label'
                size='small'
                variant='tonal'
                disabled={uploadingFile}
                startIcon={<i className='tabler-upload' />}
              >
                {uploadingFile ? 'Mengunggah...' : 'Pilih Berkas'}
                <input
                  hidden
                  type='file'
                  accept='.png,.jpg,.jpeg,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv'
                  onChange={e => void handleUploadTaskAttachment(e)}
                />
              </Button>
            </div>
            {taskAttachment && (
              <Box className='mt-2.5 flex items-center justify-between rounded-lg bg-actionHover px-3 py-1.5'>
                <Typography variant='caption' className='truncate font-medium'>
                  {taskAttachment.name} {formatBytes(taskAttachment.size)}
                </Typography>
                <IconButton size='small' color='error' onClick={() => setTaskAttachment(null)}>
                  <i className='tabler-x text-base' />
                </IconButton>
              </Box>
            )}
          </Box>

          <Box className='flex flex-wrap gap-4'>
            <FormControlLabel
              control={<Switch checked={taskPublished} onChange={e => setTaskPublished(e.target.checked)} />}
              label='Publikasikan ke Peserta'
            />
            <FormControlLabel
              control={<Switch checked={taskAllowResubmit} onChange={e => setTaskAllowResubmit(e.target.checked)} />}
              label='Izinkan Kirim Ulang'
            />
          </Box>
        </DialogContent>
        <DialogActions className='px-6 py-4'>
          <Button variant='tonal' color='secondary' onClick={() => setTaskDialogOpen(false)}>
            Batal
          </Button>
          <Button variant='contained' disabled={mutating || uploadingFile} onClick={() => void handleSaveTask()}>
            {editingTask ? 'Simpan Perubahan' : 'Terbitkan Tugas'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Penilaian Tugas & Pengembalian Per Peserta */}
      <Dialog open={Boolean(gradingRow)} onClose={() => !mutating && setGradingRow(null)} maxWidth='sm' fullWidth>
        {gradingRow && activeTask && (
          <>
            <DialogTitle component='div'>
              <Typography component='h2' variant='h6' className='font-bold'>
                Periksa &amp; Nilai Tugas: {gradingRow.fullName}
              </Typography>
              <Typography component='p' variant='caption' color='text.secondary'>
                {activeTask.title} • Bobot {activeTask.weightPercent}% • Maks. {activeTask.maxScore}
              </Typography>
            </DialogTitle>
            <DialogContent dividers className='flex flex-col gap-4 py-4'>
              {gradingRow.fileUrl && (
                <Box className='flex items-center justify-between rounded-xl border border-divider p-3'>
                  <Typography variant='body2' className='truncate font-medium'>
                    {gradingRow.fileName || 'Berkas Jawaban Peserta'}
                  </Typography>
                  <Button
                    size='small'
                    variant='tonal'
                    startIcon={<i className='tabler-eye' />}
                    onClick={() =>
                      setPreviewFile({
                        url: gradingRow.fileUrl!,
                        name: gradingRow.fileName || 'Berkas Peserta',
                        mime: gradingRow.fileMime
                      })
                    }
                  >
                    Pratinjau
                  </Button>
                </Box>
              )}

              {gradingRow.notes && (
                <Box className='rounded-xl bg-actionHover p-3'>
                  <Typography variant='caption' color='text.secondary' className='block'>
                    Catatan Jawaban Peserta:
                  </Typography>
                  <Typography variant='body2' className='mt-1 whitespace-pre-line'>
                    {gradingRow.notes}
                  </Typography>
                </Box>
              )}

              {canManage && (
                <>
                  <TextField
                    fullWidth
                    size='small'
                    type='number'
                    label={`Nilai Skor Tugas (0 - ${activeTask.maxScore})`}
                    value={gradeScoreInput}
                    onChange={e => setGradeScoreInput(e.target.value)}
                    slotProps={{ htmlInput: { min: 0, max: activeTask.maxScore, step: 0.5 } }}
                  />

                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    size='small'
                    label='Catatan Penilaian / Alasan Pengembalian Tugas (Pribadi)'
                    placeholder='Tuliskan apresiasi nilai atau penjelasan bagian yang harus direvisi peserta...'
                    value={gradeFeedbackInput}
                    onChange={e => setGradeFeedbackInput(e.target.value)}
                  />
                </>
              )}

              <Divider />

              {/* Thread Komentar Pribadi Antara Pelatih & Peserta Ini */}
              <Box>
                <Typography variant='subtitle2' className='font-bold mb-2 flex items-center gap-1.5'>
                  <i className='tabler-lock text-base text-warning' />
                  Komentar Pribadi dengan {gradingRow.fullName}
                </Typography>

                {commentsLoading ? (
                  <Skeleton variant='rounded' height={72} />
                ) : privateComments.length === 0 ? (
                  <Typography variant='caption' color='text.secondary' className='block mb-2'>
                    Belum ada percakapan pribadi pada tugas ini.
                  </Typography>
                ) : (
                  <Box className='flex flex-col gap-2 max-h-48 overflow-y-auto rounded-xl border border-divider p-2.5 mb-2.5'>
                    {privateComments.map(c => (
                      <Box
                        key={c.id}
                        className={`rounded-lg p-2.5 ${
                          c.isReturnNote ? 'border border-warning/40 bg-warning/10' : 'bg-actionHover/70'
                        }`}
                      >
                        <div className='flex items-center justify-between gap-2 mb-0.5'>
                          <div className='flex items-center gap-1.5'>
                            <Typography variant='caption' className='font-bold'>
                              {c.author.fullName}
                            </Typography>
                            <Chip size='small' variant='tonal' color='secondary' label={c.author.roleLabel} />
                            {c.isReturnNote && <Chip size='small' color='warning' label='Alasan Dikembalikan' />}
                          </div>
                          <Typography variant='caption' color='text.disabled'>
                            {formatDateTime(c.createdAt)}
                          </Typography>
                        </div>
                        <Typography variant='body2' className='whitespace-pre-line'>
                          {c.content}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                )}

                {canManage && (
                  <div className='flex items-center gap-2'>
                    <TextField
                      fullWidth
                      size='small'
                      placeholder='Kirim pesan pribadi ke peserta ini...'
                      value={privateCommentInput}
                      onChange={e => setPrivateCommentInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault()
                          void handleSendComment('PRIVATE')
                        }
                      }}
                    />
                    <Button
                      variant='tonal'
                      color='warning'
                      size='small'
                      disabled={commentSending || !privateCommentInput.trim()}
                      onClick={() => void handleSendComment('PRIVATE')}
                    >
                      Kirim
                    </Button>
                  </div>
                )}
              </Box>
            </DialogContent>
            <DialogActions className='flex flex-wrap justify-between gap-2 px-6 py-4'>
              <Button variant='tonal' color='secondary' onClick={() => setGradingRow(null)}>
                Tutup
              </Button>
              {canManage && (
                <div className='flex flex-wrap items-center gap-2'>
                  <Button
                    variant='tonal'
                    color='warning'
                    disabled={mutating}
                    startIcon={<i className='tabler-arrow-back-up' />}
                    onClick={() => void handleSaveSubmissionGrade('REVISION_REQUESTED')}
                  >
                    Kembalikan (Revisi)
                  </Button>
                  <Button
                    variant='contained'
                    color='primary'
                    disabled={mutating}
                    startIcon={<i className='tabler-check' />}
                    onClick={() => void handleSaveSubmissionGrade('GRADED')}
                  >
                    Simpan Nilai Final
                  </Button>
                </div>
              )}
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Dialog Pengaturan Nilai Otomatis vs Nilai Akhir Manual Pelatih */}
      <Dialog open={Boolean(globalRow)} onClose={() => !mutating && setGlobalRow(null)} maxWidth='sm' fullWidth>
        {globalRow && (
          <>
            <DialogTitle component='div'>
              <Typography component='h2' variant='h6' className='font-bold'>
                Kelola Nilai Tugas vs Nilai Akhir Manual
              </Typography>
              <Typography component='p' variant='caption' color='text.secondary'>
                {globalRow.fullName} • KKM: {data.training.passingScore}
              </Typography>
            </DialogTitle>
            <DialogContent dividers className='flex flex-col gap-4 py-4'>
              <Box className='rounded-xl border border-primary/20 bg-primary/5 p-3.5'>
                <div className='flex items-center justify-between gap-2'>
                  <Typography variant='subtitle2' className='font-bold text-primary'>
                    Akumulasi Nilai dari Tugas (Otomatis Terbobot)
                  </Typography>
                  <Chip
                    size='small'
                    color='primary'
                    label={globalRow.autoTaskScore !== null ? `${globalRow.autoTaskScore}` : 'Belum ada'}
                  />
                </div>
                <Typography variant='caption' color='text.secondary' className='mt-1 block'>
                  Dihitung otomatis dari bobot masing-masing tugas yang dinilai pelatih.
                </Typography>
              </Box>

              <FormControlLabel
                control={<Switch checked={useAutoTask} onChange={e => setUseAutoTask(e.target.checked)} />}
                label='Gunakan Nilai Tugas Otomatis pada komponen Tugas'
              />

              {!useAutoTask && (
                <TextField
                  fullWidth
                  size='small'
                  type='number'
                  label='Override Nilai Komponen Tugas Manual (0–100)'
                  value={manualTaskInput}
                  onChange={e => setManualTaskInput(e.target.value)}
                  slotProps={{ htmlInput: { min: 0, max: 100 } }}
                />
              )}

              <Grid container spacing={3}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size='small'
                    type='number'
                    label='Nilai Ujian (30%)'
                    value={examInput}
                    onChange={e => setExamInput(e.target.value)}
                    slotProps={{ htmlInput: { min: 0, max: 100 } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size='small'
                    type='number'
                    label='Nilai Praktik (40%)'
                    value={practiceInput}
                    onChange={e => setPracticeInput(e.target.value)}
                    slotProps={{ htmlInput: { min: 0, max: 100 } }}
                  />
                </Grid>
              </Grid>

              <Divider />

              <div>
                <Typography variant='subtitle2' className='font-bold mb-1'>
                  Sumber Nilai Akhir Pelatihan
                </Typography>
                <RadioGroup row value={finalSource} onChange={e => setFinalSource(e.target.value as 'AUTO' | 'MANUAL')}>
                  <FormControlLabel
                    value='AUTO'
                    control={<Radio size='small' />}
                    label={`Otomatis Sistem (${previewAutoGlobalFromModal})`}
                  />
                  <FormControlLabel
                    value='MANUAL'
                    control={<Radio size='small' />}
                    label='Nilai Akhir Manual Pelatih'
                  />
                </RadioGroup>
              </div>

              {finalSource === 'MANUAL' && (
                <Box className='flex flex-col gap-3 rounded-xl border border-warning/30 bg-warning/5 p-3.5'>
                  <TextField
                    fullWidth
                    size='small'
                    type='number'
                    label='Nilai Akhir Manual Pelatih (0–100)'
                    value={manualFinalInput}
                    onChange={e => setManualFinalInput(e.target.value)}
                    slotProps={{ htmlInput: { min: 0, max: 100, step: 0.5 } }}
                  />
                  <TextField
                    fullWidth
                    size='small'
                    label='Alasan Penyesuaian Nilai Manual'
                    placeholder='Contoh: Tambahan keaktifan diskusi & presentasi kelas...'
                    value={manualReasonInput}
                    onChange={e => setManualReasonInput(e.target.value)}
                  />
                </Box>
              )}

              <TextField
                fullWidth
                multiline
                rows={2}
                size='small'
                label='Catatan Umum Penilaian'
                value={globalFeedbackInput}
                onChange={e => setGlobalFeedbackInput(e.target.value)}
              />
            </DialogContent>
            <DialogActions className='px-6 py-4'>
              <Button variant='tonal' color='secondary' onClick={() => setGlobalRow(null)}>
                Batal
              </Button>
              <Button variant='contained' disabled={mutating} onClick={() => void handleSaveGlobalScore()}>
                Simpan Penilaian Global
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Dialog Pratinjau Gambar / PDF / Dokumen */}
      <Dialog open={Boolean(previewFile)} onClose={() => setPreviewFile(null)} maxWidth='md' fullWidth>
        {previewFile && (
          <>
            <DialogTitle component='div' className='flex items-center justify-between gap-3'>
              <Typography component='h2' variant='subtitle1' className='truncate font-bold'>
                {previewFile.name}
              </Typography>
              <div className='flex items-center gap-2'>
                <Button
                  size='small'
                  variant='contained'
                  component='a'
                  href={previewFile.url}
                  download={previewFile.name}
                  target='_blank'
                  rel='noopener noreferrer'
                  startIcon={<i className='tabler-download' />}
                >
                  Unduh Berkas
                </Button>
                <IconButton size='small' onClick={() => setPreviewFile(null)}>
                  <i className='tabler-x' />
                </IconButton>
              </div>
            </DialogTitle>
            <DialogContent dividers className='p-4'>
              {isImageFile(previewFile.mime, previewFile.url) ? (
                <div className='flex justify-center bg-black/5 rounded-xl p-3'>
                  <img
                    src={previewFile.url}
                    alt={previewFile.name}
                    className='max-h-[70vh] max-w-full rounded-lg object-contain'
                  />
                </div>
              ) : isPdfFile(previewFile.mime, previewFile.url) ? (
                <iframe
                  src={previewFile.url}
                  title={previewFile.name}
                  className='w-full h-[70vh] rounded-lg border border-divider'
                />
              ) : (
                <div className='flex flex-col items-center gap-3 py-10 text-center'>
                  <i className='tabler-file-text text-5xl text-primary' />
                  <Typography variant='body1' className='font-semibold'>
                    {previewFile.name}
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Dokumen ini siap diunduh untuk dibuka di perangkat Anda.
                  </Typography>
                </div>
              )}
            </DialogContent>
          </>
        )}
      </Dialog>
    </Box>
  )
}

export default TrainingAssignmentsWorkspace
