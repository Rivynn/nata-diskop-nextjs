'use client'

import { useCallback, useEffect, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

import { useDropzone } from 'react-dropzone'

import CustomAvatar from '@core/components/mui/Avatar'
import { notify } from '@/libs/toast'
import type { AssignmentCategory, AssignmentSubmissionStatus } from '@/generated/prisma/client'
import type { ParticipantAssignmentDetailDTO } from '@/services/training-assignments.service'

type Props = {
  trainingId: string
  assignmentId: string
}

const categoryStyles: Record<
  AssignmentCategory,
  {
    label: string
    badge: string
    color: 'primary' | 'info' | 'warning' | 'error'
    icon: string
    headerBg: string
  }
> = {
  FINAL_PROJECT: {
    label: 'Projek Akhir',
    badge: 'PROJEK AKHIR · UTAMA',
    color: 'error',
    icon: 'tabler-rocket',
    headerBg:
      'linear-gradient(125deg, rgba(234, 84, 85, 0.12) 0%, rgba(115, 103, 240, 0.08) 60%, transparent 100%)'
  },
  PRACTICE: {
    label: 'Praktik',
    badge: 'PRAKTIK KERJA',
    color: 'warning',
    icon: 'tabler-tools',
    headerBg: 'linear-gradient(125deg, rgba(255, 159, 67, 0.12) 0%, transparent 100%)'
  },
  QUIZ: {
    label: 'Kuis / Latihan',
    badge: 'KUIS / LATIHAN',
    color: 'info',
    icon: 'tabler-help-hexagon',
    headerBg: 'linear-gradient(125deg, rgba(0, 207, 232, 0.10) 0%, transparent 100%)'
  },
  SMALL_TASK: {
    label: 'Tugas Biasa',
    badge: 'TUGAS KELAS',
    color: 'primary',
    icon: 'tabler-notes',
    headerBg: 'linear-gradient(125deg, rgba(115, 103, 240, 0.10) 0%, transparent 100%)'
  }
}

const statusMeta: Record<
  AssignmentSubmissionStatus,
  { label: string; color: 'secondary' | 'info' | 'warning' | 'success' }
> = {
  PENDING: { label: 'Ditugaskan', color: 'secondary' },
  SUBMITTED: { label: 'Diserahkan', color: 'info' },
  REVISION_REQUESTED: { label: 'Dikembalikan (Perlu Revisi)', color: 'warning' },
  GRADED: { label: 'Sudah Dinilai', color: 'success' }
}

const formatDateTime = (iso?: string | null) => {
  if (!iso) return 'Fleksibel (Tanpa tenggat)'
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

const ParticipantTaskDetailView = ({ trainingId, assignmentId }: Props) => {
  const [data, setData] = useState<ParticipantAssignmentDetailDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form Submission State
  const [notesInput, setNotesInput] = useState('')
  const [uploadedFile, setUploadedFile] = useState<{
    url: string
    name: string
    mime: string
    size: number
  } | null>(null)
  const [isEditingSubmission, setIsEditingSubmission] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Comments State
  const [classCommentInput, setClassCommentInput] = useState('')
  const [privateCommentInput, setPrivateCommentInput] = useState('')
  const [sendingComment, setSendingComment] = useState<'CLASS' | 'PRIVATE' | null>(null)

  // File Preview Modal
  const [previewFile, setPreviewFile] = useState<{
    url: string
    name: string
    mime?: string | null
  } | null>(null)

  const syncFormFromDetail = useCallback((detail: ParticipantAssignmentDetailDTO) => {
    const sub = detail.assignment.submission
    setNotesInput(sub?.notes ?? '')
    setUploadedFile(
      sub?.fileUrl
        ? {
            url: sub.fileUrl,
            name: sub.fileName || 'Berkas Jawaban',
            mime: sub.fileMime || 'application/octet-stream',
            size: sub.fileSize || 0
          }
        : null
    )
    setIsEditingSubmission(!sub || sub.status === 'REVISION_REQUESTED')
  }, [])

  const loadDetail = useCallback(async () => {
    if (!trainingId || !assignmentId) return
    try {
      setLoading(true)
      setError(null)
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/tasks/${encodeURIComponent(assignmentId)}`,
        { cache: 'no-store' }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memuat detail tugas.')
      }
      const detail = json.data as ParticipantAssignmentDetailDTO
      setData(detail)
      syncFormFromDetail(detail)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail tugas.')
    } finally {
      setLoading(false)
    }
  }, [assignmentId, syncFormFromDetail, trainingId])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  const uploadSelectedFile = useCallback(async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      notify.error('Ukuran berkas maksimal 5 MB. Kompres gambar atau PDF terlebih dahulu.')
      return
    }

    setUploading(true)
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
      setUploadedFile(json.data)
      notify.success('Berkas siap diserahkan.')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal mengunggah berkas.')
    } finally {
      setUploading(false)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    multiple: false,
    maxSize: 5 * 1024 * 1024,
    disabled: uploading || submitting,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-powerpoint': ['.ppt'],
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
      'text/plain': ['.txt'],
      'text/csv': ['.csv']
    },
    onDropAccepted: files => {
      if (files[0]) void uploadSelectedFile(files[0])
    },
    onDropRejected: rejections => {
      const reason = rejections[0]?.errors[0]
      if (reason?.code === 'file-too-large') {
        notify.error('Ukuran berkas melebihi batas maksimal 5 MB.')
      } else {
        notify.error('Format berkas tidak didukung. Gunakan Gambar, PDF, Word, Excel, atau PPT.')
      }
    }
  })

  const handleSubmitTask = async () => {
    if (!notesInput.trim() && !uploadedFile?.url) {
      notify.error('Unggah berkas (Gambar / PDF / Dokumen) atau isi catatan jawaban terlebih dahulu.')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/tasks/${encodeURIComponent(assignmentId)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            notes: notesInput.trim() || null,
            fileUrl: uploadedFile?.url ?? null,
            fileName: uploadedFile?.name ?? null,
            fileMime: uploadedFile?.mime ?? null,
            fileSize: uploadedFile?.size ?? null
          })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal menyerahkan tugas.')
      }
      const detail = json.data as ParticipantAssignmentDetailDTO
      setData(detail)
      syncFormFromDetail(detail)
      notify.success('Tugas berhasil diserahkan!')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menyerahkan tugas.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUnsubmitTask = async () => {
    setSubmitting(true)
    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/tasks/${encodeURIComponent(assignmentId)}`,
        { method: 'DELETE' }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal membatalkan pengiriman.')
      }
      const detail = json.data as ParticipantAssignmentDetailDTO
      setData(detail)
      syncFormFromDetail(detail)
      notify.success('Pengiriman dibatalkan. Anda dapat mengganti berkas sekarang.')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal membatalkan pengiriman.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSendComment = async (scope: 'CLASS' | 'PRIVATE') => {
    const content = scope === 'CLASS' ? classCommentInput.trim() : privateCommentInput.trim()
    if (!content) return

    setSendingComment(scope)
    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/tasks/${encodeURIComponent(assignmentId)}/comments`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scope, content })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal mengirim komentar.')
      }
      setData(json.data as ParticipantAssignmentDetailDTO)
      if (scope === 'CLASS') setClassCommentInput('')
      else setPrivateCommentInput('')
      notify.success('Komentar berhasil dikirim.')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal mengirim komentar.')
    } finally {
      setSendingComment(null)
    }
  }

  if (loading && !data) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={52} />
        </Grid>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Skeleton variant='rounded' height={380} />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Skeleton variant='rounded' height={380} />
        </Grid>
      </Grid>
    )
  }

  if (error || !data) {
    return (
      <Alert
        severity='error'
        action={
          <Button color='inherit' size='small' onClick={() => void loadDetail()}>
            Muat Ulang
          </Button>
        }
      >
        {error || 'Detail tugas tidak ditemukan.'}
      </Alert>
    )
  }

  const { assignment } = data
  const catStyle = categoryStyles[assignment.category]
  const sub = assignment.submission
  const currentStatus: AssignmentSubmissionStatus = sub?.status ?? 'PENDING'
  const st = statusMeta[currentStatus]
  const tasksListHref = `/participant/trainings/${data.training.id}/learning/tasks`
  const canEditOrResubmit =
    !sub ||
    currentStatus === 'REVISION_REQUESTED' ||
    (currentStatus === 'GRADED' && assignment.allowResubmit && isEditingSubmission) ||
    isEditingSubmission

  return (
    <Grid container spacing={6}>
      {/* Top Back Bar */}
      <Grid size={{ xs: 12 }}>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-3 min-w-0'>
            <Button
              component={Link}
              href={tasksListHref}
              variant='tonal'
              color='secondary'
              size='small'
              startIcon={<i className='tabler-arrow-left' />}
            >
              Daftar Tugas
            </Button>
            <div className='min-w-0'>
              <Typography variant='caption' color='text.secondary' className='block truncate'>
                {data.training.code} • {data.training.title}
              </Typography>
            </div>
          </div>

          <Chip size='small' variant='tonal' color={st.color} label={st.label} />
        </div>
      </Grid>

      {/* Left Column: Classroom Assignment Instructions & Public Class Comments */}
      <Grid size={{ xs: 12, lg: 8 }}>
        <div className='flex flex-col gap-6'>
          <Card variant='outlined' className='overflow-hidden rounded-2xl'>
            {/* Category-tinted Classroom Header */}
            <Box
              className='border-b border-divider p-6'
              sx={{ background: catStyle.headerBg }}
            >
              <div className='flex items-start gap-4'>
                <CustomAvatar
                  variant='rounded'
                  skin={assignment.category === 'FINAL_PROJECT' ? 'filled' : 'light'}
                  color={catStyle.color}
                  size={52}
                  className='shrink-0'
                >
                  <i className={`${catStyle.icon} text-2xl`} />
                </CustomAvatar>

                <div className='min-w-0 flex-1'>
                  <div className='flex flex-wrap items-center gap-2 mb-2'>
                    <Chip
                      size='small'
                      variant={assignment.category === 'FINAL_PROJECT' ? 'filled' : 'tonal'}
                      color={catStyle.color}
                      label={catStyle.badge}
                      sx={{ fontWeight: 700 }}
                    />
                    <Chip
                      size='small'
                      variant='outlined'
                      color={assignment.category === 'FINAL_PROJECT' ? 'error' : 'primary'}
                      label={`Bobot ${assignment.weightPercent}% dari Komponen Tugas`}
                      sx={{ fontWeight: 600 }}
                    />
                  </div>

                  <Typography variant='h4' className='font-bold text-textPrimary leading-snug'>
                    {assignment.title}
                  </Typography>

                  <div className='mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-textSecondary'>
                    <Typography variant='caption' color='text.secondary'>
                      <i className='tabler-user text-sm align-text-bottom mr-1' />
                      {assignment.createdByName || 'Instruktur Pelatihan'}
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      <i className='tabler-calendar-due text-sm align-text-bottom mr-1' />
                      Tenggat: <strong>{formatDateTime(assignment.dueDate)}</strong>
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      <i className='tabler-award text-sm align-text-bottom mr-1' />
                      {assignment.maxScore} Poin Maksimal
                    </Typography>
                    {assignment.sessionTitle && (
                      <Typography variant='caption' color='text.secondary'>
                        <i className='tabler-bookmark text-sm align-text-bottom mr-1' />
                        {assignment.sessionTitle}
                      </Typography>
                    )}
                  </div>
                </div>
              </div>
            </Box>

            <CardContent className='p-6'>
              <Typography variant='subtitle2' className='font-bold text-textPrimary mb-2'>
                Instruksi &amp; Deskripsi Tugas
              </Typography>
              {assignment.description ? (
                <Typography
                  variant='body1'
                  color='text.secondary'
                  className='whitespace-pre-line leading-relaxed'
                >
                  {assignment.description}
                </Typography>
              ) : (
                <Typography variant='body2' color='text.disabled'>
                  Tidak ada deskripsi tambahan dari instruktur.
                </Typography>
              )}

              {assignment.attachmentUrl && (
                <Box className='mt-6'>
                  <Typography variant='subtitle2' className='font-bold text-textPrimary mb-2.5'>
                    Materi / Panduan Lampiran
                  </Typography>
                  <Box className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-divider bg-actionHover/40 p-3.5'>
                    <div className='flex items-center gap-3 min-w-0'>
                      <CustomAvatar variant='rounded' skin='light' color='info' size={42}>
                        <i
                          className={
                            isImageFile(assignment.attachmentMime, assignment.attachmentUrl)
                              ? 'tabler-photo text-xl'
                              : 'tabler-file-type-pdf text-xl'
                          }
                        />
                      </CustomAvatar>
                      <div className='min-w-0'>
                        <Typography variant='body2' className='font-semibold truncate'>
                          {assignment.attachmentName || 'Lampiran Tugas Pelatihan'}
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          {formatBytes(assignment.attachmentSize) || 'Dokumen referensi'}
                        </Typography>
                      </div>
                    </div>

                    <div className='flex items-center gap-2'>
                      <Button
                        size='small'
                        variant='tonal'
                        color='primary'
                        startIcon={<i className='tabler-eye' />}
                        onClick={() =>
                          setPreviewFile({
                            url: assignment.attachmentUrl!,
                            name: assignment.attachmentName || 'Lampiran Tugas',
                            mime: assignment.attachmentMime
                          })
                        }
                      >
                        Pratinjau
                      </Button>
                      <Button
                        size='small'
                        variant='outlined'
                        color='secondary'
                        component='a'
                        href={assignment.attachmentUrl}
                        download={assignment.attachmentName || 'lampiran'}
                        target='_blank'
                        rel='noopener noreferrer'
                        startIcon={<i className='tabler-download' />}
                      >
                        Unduh
                      </Button>
                    </div>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Komentar Kelas (Public Classroom Thread) */}
          <Card variant='outlined' className='rounded-2xl'>
            <CardContent className='p-6'>
              <div className='flex items-center justify-between gap-2 mb-4'>
                <div className='flex items-center gap-2'>
                  <i className='tabler-messages text-xl text-primary' />
                  <Typography variant='h6' className='font-bold'>
                    Komentar Kelas
                  </Typography>
                  <Chip size='small' variant='tonal' color='primary' label={data.classComments.length} />
                </div>
                <Typography variant='caption' color='text.secondary'>
                  Terlihat oleh seluruh peserta &amp; pelatih di kelas ini
                </Typography>
              </div>

              {data.classComments.length === 0 ? (
                <Box className='rounded-xl bg-actionHover/50 px-4 py-6 text-center mb-4'>
                  <Typography variant='body2' color='text.secondary'>
                    Belum ada komentar kelas. Ajukan pertanyaan mengenai instruksi tugas di bawah.
                  </Typography>
                </Box>
              ) : (
                <div className='flex flex-col gap-3 mb-5'>
                  {data.classComments.map(comment => (
                    <Box key={comment.id} className='flex items-start gap-3'>
                      <Avatar
                        src={comment.author.avatarUrl || undefined}
                        alt={comment.author.fullName}
                        sx={{ width: 34, height: 34 }}
                      >
                        {comment.author.fullName.charAt(0)}
                      </Avatar>
                      <Box className='min-w-0 flex-1 rounded-xl border border-divider bg-actionHover/30 px-3.5 py-2.5'>
                        <div className='flex flex-wrap items-center justify-between gap-2 mb-1'>
                          <div className='flex items-center gap-2'>
                            <Typography variant='subtitle2' className='font-bold'>
                              {comment.author.fullName}
                            </Typography>
                            <Chip
                              size='small'
                              variant='tonal'
                              color={
                                comment.author.roleLabel === 'Pelatih' ||
                                comment.author.roleLabel === 'Admin'
                                  ? 'primary'
                                  : 'secondary'
                              }
                              label={comment.author.roleLabel}
                            />
                          </div>
                          <Typography variant='caption' color='text.disabled'>
                            {formatDateTime(comment.createdAt)}
                          </Typography>
                        </div>
                        <Typography variant='body2' className='whitespace-pre-line'>
                          {comment.content}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </div>
              )}

              <div className='flex items-start gap-2.5'>
                <TextField
                  fullWidth
                  size='small'
                  multiline
                  maxRows={3}
                  placeholder='Tambahkan komentar kelas mengenai tugas ini...'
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
                  color='primary'
                  disabled={sendingComment === 'CLASS' || !classCommentInput.trim()}
                  onClick={() => void handleSendComment('CLASS')}
                  startIcon={<i className='tabler-send' />}
                  className='shrink-0'
                >
                  Kirim
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </Grid>

      {/* Right Column: "Tugas Anda" Vuexy Uploader + Private Comments */}
      <Grid size={{ xs: 12, lg: 4 }}>
        <div className='flex flex-col gap-6'>
          {/* Vuexy Card: Tugas Anda */}
          <Card variant='outlined' className='rounded-2xl shadow-sm'>
            <CardContent className='p-6'>
              <div className='flex items-center justify-between gap-2 mb-4'>
                <Typography variant='h6' className='font-bold'>
                  Tugas Anda
                </Typography>
                <Chip size='small' variant='tonal' color={st.color} label={st.label} />
              </div>

              {/* Returned Alert */}
              {currentStatus === 'REVISION_REQUESTED' && (
                <Alert
                  severity='warning'
                  icon={<i className='tabler-arrow-back-up text-lg' />}
                  className='mb-4'
                >
                  <Typography variant='subtitle2' className='font-bold'>
                    Dikembalikan Pelatih untuk Revisi
                  </Typography>
                  <Typography variant='caption' className='block mt-0.5'>
                    {sub?.feedback || 'Silakan perbaiki berkas sesuai komentar pribadi dan serahkan ulang.'}
                  </Typography>
                </Alert>
              )}

              {/* Graded Score Banner */}
              {sub?.score !== null && sub?.score !== undefined && (
                <Box className='mb-4 rounded-xl border border-success/30 bg-success/5 p-4'>
                  <div className='flex items-center justify-between gap-2'>
                    <Typography variant='caption' color='text.secondary' className='font-semibold'>
                      Nilai Diperoleh
                    </Typography>
                    <Chip
                      size='small'
                      color='success'
                      label={`+${sub.weightedContribution} poin tugas`}
                    />
                  </div>
                  <Typography variant='h3' color='success.main' className='font-bold mt-1'>
                    {sub.score}
                    <Typography component='span' variant='h6' color='text.secondary'>
                      {' '}
                      / {assignment.maxScore}
                    </Typography>
                  </Typography>
                  {sub.feedback && currentStatus !== 'REVISION_REQUESTED' && (
                    <Typography variant='caption' color='text.secondary' className='mt-2 block'>
                      Catatan Pelatih: &ldquo;{sub.feedback}&rdquo;
                    </Typography>
                  )}
                </Box>
              )}

              {/* Submitted Summary Read Mode (when already submitted and not currently editing) */}
              {sub && !canEditOrResubmit ? (
                <Box className='flex flex-col gap-3'>
                  <Typography variant='caption' color='text.secondary'>
                    Diserahkan pada {formatDateTime(sub.submittedAt)}
                  </Typography>

                  {sub.fileUrl && (
                    <Box className='flex items-center justify-between gap-2 rounded-xl border border-divider bg-actionHover/40 p-3'>
                      <div className='flex items-center gap-2.5 min-w-0'>
                        <CustomAvatar variant='rounded' skin='light' color='primary' size={36}>
                          <i
                            className={
                              isImageFile(sub.fileMime, sub.fileUrl)
                                ? 'tabler-photo text-lg'
                                : 'tabler-file-text text-lg'
                            }
                          />
                        </CustomAvatar>
                        <div className='min-w-0'>
                          <Typography variant='body2' className='font-semibold truncate'>
                            {sub.fileName || 'Berkas Jawaban'}
                          </Typography>
                          <Typography variant='caption' color='text.secondary'>
                            {formatBytes(sub.fileSize)}
                          </Typography>
                        </div>
                      </div>
                      <IconButton
                        size='small'
                        color='primary'
                        onClick={() =>
                          setPreviewFile({
                            url: sub.fileUrl!,
                            name: sub.fileName || 'Jawaban Saya',
                            mime: sub.fileMime
                          })
                        }
                      >
                        <i className='tabler-eye' />
                      </IconButton>
                    </Box>
                  )}

                  {sub.notes && (
                    <Box className='rounded-xl bg-actionHover/60 p-3'>
                      <Typography variant='caption' color='text.secondary' className='block'>
                        Catatan Anda:
                      </Typography>
                      <Typography variant='body2' className='mt-0.5 whitespace-pre-line'>
                        {sub.notes}
                      </Typography>
                    </Box>
                  )}

                  <Divider className='my-1' />

                  {currentStatus === 'SUBMITTED' && (
                    <Button
                      fullWidth
                      variant='outlined'
                      color='secondary'
                      disabled={submitting}
                      startIcon={<i className='tabler-rotate-2' />}
                      onClick={() => void handleUnsubmitTask()}
                    >
                      Batalkan Pengiriman
                    </Button>
                  )}

                  {currentStatus === 'GRADED' && assignment.allowResubmit && (
                    <Button
                      fullWidth
                      variant='tonal'
                      color='primary'
                      startIcon={<i className='tabler-refresh' />}
                      onClick={() => setIsEditingSubmission(true)}
                    >
                      Kirim Pembaruan Jawaban
                    </Button>
                  )}
                </Box>
              ) : (
                /* Vuexy File Uploader Dropzone + Notes + Proper Button Placement */
                <Box className='flex flex-col gap-4'>
                  <Box
                    {...getRootProps()}
                    className={`cursor-pointer rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                      isDragActive
                        ? 'border-primary bg-primary/10'
                        : 'border-divider hover:border-primary/60 hover:bg-actionHover/40'
                    }`}
                  >
                    <input {...getInputProps()} />
                    <CustomAvatar
                      variant='rounded'
                      skin='light'
                      color='primary'
                      size={46}
                      className='mx-auto mb-2.5'
                    >
                      <i className='tabler-upload text-xl' />
                    </CustomAvatar>
                    <Typography variant='body2' className='font-bold'>
                      {isDragActive
                        ? 'Lepaskan berkas di sini...'
                        : 'Seret berkas ke sini atau klik pilih'}
                    </Typography>
                    <Typography variant='caption' color='text.secondary' className='mt-1 block'>
                      Gambar (PNG/JPG/WEBP), PDF, DOCX, XLSX, PPTX • Maks 5 MB
                    </Typography>
                  </Box>

                  {uploading && <LinearProgress className='rounded' />}

                  {uploadedFile && (
                    <Box className='flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3'>
                      <div className='flex items-center gap-2.5 min-w-0'>
                        <CustomAvatar variant='rounded' skin='light' color='primary' size={36}>
                          <i
                            className={
                              isImageFile(uploadedFile.mime, uploadedFile.url)
                                ? 'tabler-photo text-lg'
                                : 'tabler-file-text text-lg'
                            }
                          />
                        </CustomAvatar>
                        <div className='min-w-0'>
                          <Typography variant='body2' className='truncate font-semibold'>
                            {uploadedFile.name}
                          </Typography>
                          <Typography variant='caption' color='text.secondary'>
                            {formatBytes(uploadedFile.size)}
                          </Typography>
                        </div>
                      </div>
                      <div className='flex items-center gap-1 shrink-0'>
                        <IconButton
                          size='small'
                          color='primary'
                          onClick={() =>
                            setPreviewFile({
                              url: uploadedFile.url,
                              name: uploadedFile.name,
                              mime: uploadedFile.mime
                            })
                          }
                        >
                          <i className='tabler-eye text-base' />
                        </IconButton>
                        <IconButton
                          size='small'
                          color='error'
                          onClick={() => setUploadedFile(null)}
                        >
                          <i className='tabler-trash text-base' />
                        </IconButton>
                      </div>
                    </Box>
                  )}

                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    size='small'
                    label='Catatan Jawaban (Opsional jika unggah file)'
                    placeholder='Tulis catatan hasil pekerjaan Anda untuk pelatih...'
                    value={notesInput}
                    onChange={e => setNotesInput(e.target.value)}
                  />

                  <div className='flex flex-col gap-2 pt-1'>
                    <Button
                      fullWidth
                      variant='contained'
                      color={currentStatus === 'REVISION_REQUESTED' ? 'warning' : 'primary'}
                      disabled={submitting || uploading}
                      startIcon={
                        <i
                          className={
                            currentStatus === 'REVISION_REQUESTED'
                              ? 'tabler-send'
                              : 'tabler-check'
                          }
                        />
                      }
                      onClick={() => void handleSubmitTask()}
                    >
                      {submitting
                        ? 'Menyerahkan...'
                        : currentStatus === 'REVISION_REQUESTED'
                          ? 'Serahkan Ulang Revisi'
                          : 'Serahkan Tugas'}
                    </Button>

                    {sub && isEditingSubmission && currentStatus !== 'REVISION_REQUESTED' && (
                      <Button
                        fullWidth
                        variant='tonal'
                        color='secondary'
                        size='small'
                        onClick={() => syncFormFromDetail(data)}
                      >
                        Batal Ubah
                      </Button>
                    )}
                  </div>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Komentar Pribadi (1-to-1 with Instructor, including Return Notes) */}
          <Card variant='outlined' className='rounded-2xl'>
            <CardContent className='p-6'>
              <div className='flex items-center justify-between gap-2 mb-3'>
                <div className='flex items-center gap-2'>
                  <i className='tabler-lock text-lg text-warning' />
                  <Typography variant='subtitle1' className='font-bold'>
                    Komentar Pribadi
                  </Typography>
                </div>
                <Chip size='small' variant='tonal' color='secondary' label='Pribadi ke Pelatih' />
              </div>

              {data.privateComments.length === 0 ? (
                <Typography variant='caption' color='text.secondary' className='block mb-3'>
                  Belum ada komentar pribadi. Pesan di sini hanya terlihat oleh Anda dan instruktur.
                </Typography>
              ) : (
                <Box className='flex flex-col gap-2.5 max-h-64 overflow-y-auto mb-3 pr-1'>
                  {data.privateComments.map(c => (
                    <Box
                      key={c.id}
                      className={`rounded-xl p-3 ${
                        c.isReturnNote
                          ? 'border border-warning/40 bg-warning/10'
                          : 'bg-actionHover/60'
                      }`}
                    >
                      <div className='flex items-center justify-between gap-2 mb-1'>
                        <div className='flex items-center gap-1.5 flex-wrap'>
                          <Typography variant='caption' className='font-bold'>
                            {c.author.fullName}
                          </Typography>
                          {c.isReturnNote && (
                            <Chip size='small' color='warning' label='Alasan Dikembalikan' />
                          )}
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

              <div className='flex items-center gap-2'>
                <TextField
                  fullWidth
                  size='small'
                  placeholder='Tulis pesan pribadi ke pelatih...'
                  value={privateCommentInput}
                  onChange={e => setPrivateCommentInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      void handleSendComment('PRIVATE')
                    }
                  }}
                />
                <IconButton
                  color='primary'
                  disabled={sendingComment === 'PRIVATE' || !privateCommentInput.trim()}
                  onClick={() => void handleSendComment('PRIVATE')}
                >
                  <i className='tabler-send' />
                </IconButton>
              </div>
            </CardContent>
          </Card>
        </div>
      </Grid>

      {/* Dialog Pratinjau Berkas (Safe HTML nesting) */}
      <Dialog
        open={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        maxWidth='md'
        fullWidth
      >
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
                  Unduh
                </Button>
                <IconButton size='small' onClick={() => setPreviewFile(null)}>
                  <i className='tabler-x' />
                </IconButton>
              </div>
            </DialogTitle>
            <DialogContent dividers className='p-4'>
              {isImageFile(previewFile.mime, previewFile.url) ? (
                <div className='flex justify-center rounded-xl bg-black/5 p-3'>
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
                  className='h-[70vh] w-full rounded-lg border border-divider'
                />
              ) : (
                <div className='flex flex-col items-center gap-3 py-10 text-center'>
                  <i className='tabler-file-text text-5xl text-primary' />
                  <Typography variant='body1' className='font-semibold'>
                    {previewFile.name}
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Klik tombol Unduh di kanan atas untuk membuka dokumen.
                  </Typography>
                </div>
              )}
            </DialogContent>
          </>
        )}
      </Dialog>
    </Grid>
  )
}

export default ParticipantTaskDetailView
