'use client'

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControl from '@mui/material/FormControl'
import IconButton from '@mui/material/IconButton'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'

import Swal from 'sweetalert2'

import CustomAvatar from '@core/components/mui/Avatar'
import OptionMenu from '@core/components/option-menu'
import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

type Props = {
  instructorId?: string
  detailsState?: UseInstructorDetailsReturn
  uploadTriggerKey?: number
}

type DocumentStatus = 'verified' | 'pending' | 'rejected'
type DocumentTypeCode = 'KTP' | 'IJAZAH' | 'KOMPETENSI' | 'PELATIHAN' | 'ADDITIONAL'

type InstructorDocument = {
  id: string
  documentType: DocumentTypeCode
  name: string
  type: string
  fileName: string
  fileSize: string
  fileUrl?: string
  mimeType?: string
  uploadedAt: string
  status: DocumentStatus
  rejectionReason?: string | null
  sensitive?: boolean
}

const DOCUMENT_TYPE_OPTIONS: { value: DocumentTypeCode; label: string; category: string }[] = [
  { value: 'KTP', label: 'Kartu Tanda Penduduk (KTP)', category: 'Identitas' },
  { value: 'IJAZAH', label: 'Ijazah Terakhir', category: 'Pendidikan' },
  { value: 'KOMPETENSI', label: 'Sertifikat Kompetensi', category: 'Sertifikasi' },
  { value: 'PELATIHAN', label: 'Sertifikat Pelatihan', category: 'Sertifikasi' },
  { value: 'ADDITIONAL', label: 'Dokumen Pendukung', category: 'Lainnya' }
]

const normalizeStatus = (raw?: string): DocumentStatus => {
  const val = (raw || '').trim().toUpperCase()
  if (val === 'VERIFIED' || val === 'APPROVED') return 'verified'
  if (val === 'REJECTED' || val === 'DECLINED') return 'rejected'
  return 'pending'
}

const normalizeDocTypeCode = (raw?: string): DocumentTypeCode => {
  const val = (raw || '').trim().toUpperCase()
  if (val === 'KTP' || val === 'IJAZAH' || val === 'KOMPETENSI' || val === 'PELATIHAN') {
    return val
  }
  return 'ADDITIONAL'
}

const formatDocCategory = (code: DocumentTypeCode, rawType?: string) => {
  if (rawType && !['KTP', 'IJAZAH', 'KOMPETENSI', 'PELATIHAN', 'ADDITIONAL'].includes(rawType.toUpperCase())) {
    return rawType
  }
  const found = DOCUMENT_TYPE_OPTIONS.find(opt => opt.value === code)
  return found?.category || 'Lainnya'
}

const formatFileSize = (size?: number | string | null) => {
  if (typeof size === 'string' && size.trim()) return size
  if (typeof size !== 'number' || Number.isNaN(size) || size <= 0) return '-'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

const formatDateLabel = (dateStr?: string | null) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

const DocumentCard = ({ instructorId, detailsState, uploadTriggerKey = 0 }: Props) => {
  const rawDocs = useMemo(() => {
    const detail = detailsState?.detail
    const list = Array.isArray(detail?.documents) ? detail.documents : []

    return list.map(
      (
        doc: {
          id?: string | number
          documentType?: string
          key?: string
          title?: string
          name?: string
          type?: string
          fileName?: string
          fileSize?: number | string | null
          fileUrl?: string
          mimeType?: string
          fileType?: string
          uploadedAt?: string
          createdAt?: string
          status?: string
          rejectionReason?: string | null
          sensitive?: boolean
        },
        idx: number
      ): InstructorDocument => {
        const docTypeCode = normalizeDocTypeCode(doc.documentType || doc.key || doc.type)
        return {
          id: String(doc.id ?? `doc-${idx}`),
          documentType: docTypeCode,
          name: doc.title || doc.name || doc.fileName || `Dokumen ${idx + 1}`,
          type: formatDocCategory(docTypeCode, doc.type),
          fileName: doc.fileName || 'dokumen.pdf',
          fileSize: formatFileSize(doc.fileSize),
          fileUrl: doc.fileUrl,
          mimeType: doc.mimeType || doc.fileType,
          uploadedAt: doc.uploadedAt || doc.createdAt || '',
          status: normalizeStatus(doc.status),
          rejectionReason: doc.rejectionReason ?? null,
          sensitive: doc.sensitive ?? docTypeCode === 'KTP'
        }
      }
    )
  }, [detailsState?.detail])

  const [documents, setDocuments] = useState<InstructorDocument[]>(rawDocs)
  const [previewDocument, setPreviewDocument] = useState<InstructorDocument | null>(null)
  const [revealSensitive, setRevealSensitive] = useState(false)
  const [busyDocId, setBusyDocId] = useState<string | null>(null)

  // Modal Tambah Dokumen
  const [addOpen, setAddOpen] = useState(false)
  const [newDocType, setNewDocType] = useState<DocumentTypeCode>('ADDITIONAL')
  const [newDocTitle, setNewDocTitle] = useState('')
  const [newDocFile, setNewDocFile] = useState<File | null>(null)
  const [uploadingNew, setUploadingNew] = useState(false)

  const replaceFileInputRef = useRef<HTMLInputElement | null>(null)
  const replacingDocRef = useRef<InstructorDocument | null>(null)

  useEffect(() => {
    setDocuments(rawDocs)
  }, [rawDocs])

  useEffect(() => {
    if (uploadTriggerKey > 0) {
      setNewDocType('ADDITIONAL')
      setNewDocTitle('')
      setNewDocFile(null)
      setAddOpen(true)
    }
  }, [uploadTriggerKey])

  const targetId = instructorId || detailsState?.detail?.id

  const openPreview = (doc: InstructorDocument) => {
    setRevealSensitive(false)
    setPreviewDocument(doc)
  }

  const getStatus = (status: InstructorDocument['status']) => {
    switch (status) {
      case 'verified':
        return {
          label: 'Terverifikasi',
          color: 'success' as const,
          icon: 'tabler-circle-check'
        }
      case 'rejected':
        return {
          label: 'Ditolak',
          color: 'error' as const,
          icon: 'tabler-circle-x'
        }
      default:
        return {
          label: 'Menunggu Verifikasi',
          color: 'warning' as const,
          icon: 'tabler-clock'
        }
    }
  }

  const verifiedCount = documents.filter(doc => doc.status === 'verified').length
  const pendingCount = documents.filter(doc => doc.status === 'pending').length
  const rejectedCount = documents.filter(doc => doc.status === 'rejected').length

  const updateDocumentStatusApi = async (
    document: InstructorDocument,
    nextStatus: 'VERIFIED' | 'REJECTED',
    rejectionReason?: string
  ) => {
    if (!targetId) throw new Error('ID pelatih tidak ditemukan.')

    setBusyDocId(document.id)
    try {
      const res = await fetch(
        `/api/admin/instructors/${encodeURIComponent(String(targetId))}/documents/${encodeURIComponent(document.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            status: nextStatus,
            ...(rejectionReason !== undefined ? { rejectionReason } : {})
          })
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memperbarui status dokumen.')
      }

      const mappedStatus: DocumentStatus = nextStatus === 'VERIFIED' ? 'verified' : 'rejected'
      setDocuments(current =>
        current.map(item =>
          item.id === document.id
            ? {
              ...item,
              status: mappedStatus,
              rejectionReason: nextStatus === 'REJECTED' ? rejectionReason || null : null
            }
            : item
        )
      )
      await detailsState?.refetch?.()
    } finally {
      setBusyDocId(null)
    }
  }

  const handleVerify = async (document: InstructorDocument) => {
    const result = await Swal.fire({
      title: 'Verifikasi Dokumen?',
      html: `
        <div style="text-align:center">
          <div style="font-weight:600;margin-bottom:6px">${document.name}</div>
          <div style="font-size:13px;color:#6b7280">Dokumen akan ditandai sebagai terverifikasi.</div>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, Verifikasi',
      cancelButtonText: 'Batal',
      reverseButtons: true
    })

    if (!result.isConfirmed) return

    try {
      await updateDocumentStatusApi(document, 'VERIFIED')
      await Swal.fire({
        title: 'Dokumen Terverifikasi',
        text: `${document.name} berhasil diverifikasi.`,
        icon: 'success',
        confirmButtonText: 'Selesai'
      })
    } catch (err) {
      await Swal.fire({
        title: 'Gagal',
        text: err instanceof Error ? err.message : 'Gagal memverifikasi dokumen.',
        icon: 'error'
      })
    }
  }

  const handleReject = async (document: InstructorDocument) => {
    const result = await Swal.fire({
      title: 'Tolak Dokumen?',
      html: `
        <div style="text-align:center">
          <div style="font-weight:600;margin-bottom:6px">${document.name}</div>
          <div style="font-size:13px;color:#6b7280">Masukkan alasan penolakan (opsional).</div>
        </div>
      `,
      input: 'text',
      inputPlaceholder: 'Contoh: Scan buram / dokumen kedaluwarsa',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Tolak',
      cancelButtonText: 'Batal',
      reverseButtons: true
    })

    if (!result.isConfirmed) return

    try {
      await updateDocumentStatusApi(document, 'REJECTED', String(result.value || '').trim())
      await Swal.fire({
        title: 'Dokumen Ditolak',
        text: `${document.name} ditandai sebagai ditolak.`,
        icon: 'success',
        confirmButtonText: 'Selesai'
      })
    } catch (err) {
      await Swal.fire({
        title: 'Gagal',
        text: err instanceof Error ? err.message : 'Gagal menolak dokumen.',
        icon: 'error'
      })
    }
  }

  const handleDelete = async (document: InstructorDocument) => {
    const result = await Swal.fire({
      title: 'Hapus Dokumen?',
      html: `
        <div style="text-align:center">
          <div style="font-weight:600;margin-bottom:6px">${document.name}</div>
          <div style="font-size:13px;color:#6b7280">Dokumen yang dihapus tidak dapat dikembalikan.</div>
        </div>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      reverseButtons: true,
      confirmButtonColor: '#d32f2f'
    })

    if (!result.isConfirmed || !targetId) return

    setBusyDocId(document.id)
    try {
      const res = await fetch(
        `/api/admin/instructors/${encodeURIComponent(String(targetId))}/documents/${encodeURIComponent(document.id)}`,
        { method: 'DELETE', credentials: 'include' }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menghapus dokumen.')
      }

      setDocuments(current => current.filter(item => item.id !== document.id))
      setPreviewDocument(current => (current?.id === document.id ? null : current))
      await detailsState?.refetch?.()

      await Swal.fire({
        title: 'Dokumen Dihapus',
        text: `${document.name} berhasil dihapus.`,
        icon: 'success',
        confirmButtonText: 'Selesai'
      })
    } catch (err) {
      await Swal.fire({
        title: 'Gagal',
        text: err instanceof Error ? err.message : 'Gagal menghapus dokumen.',
        icon: 'error'
      })
    } finally {
      setBusyDocId(null)
    }
  }

  const handleReplaceClick = (document: InstructorDocument) => {
    replacingDocRef.current = document
    replaceFileInputRef.current?.click()
  }

  const handleReplaceFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    const targetDoc = replacingDocRef.current
    event.target.value = ''
    replacingDocRef.current = null

    if (!file || !targetDoc || !targetId) return

    setBusyDocId(targetDoc.id)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch(
        `/api/admin/instructors/${encodeURIComponent(String(targetId))}/documents/${encodeURIComponent(targetDoc.id)}`,
        {
          method: 'PUT',
          credentials: 'include',
          body: formData
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal mengganti dokumen.')
      }

      const updated = json.data
      setDocuments(current =>
        current.map(item =>
          item.id === targetDoc.id
            ? {
              ...item,
              fileName: updated?.fileName || file.name,
              fileSize: formatFileSize(updated?.fileSize ?? file.size),
              fileUrl: updated?.fileUrl ?? item.fileUrl,
              mimeType: updated?.mimeType || file.type,
              status: 'pending',
              rejectionReason: null
            }
            : item
        )
      )
      await detailsState?.refetch?.()

      await Swal.fire({
        title: 'Dokumen Diperbarui',
        text: `${targetDoc.name} berhasil diganti dengan ${file.name}.`,
        icon: 'success',
        confirmButtonText: 'Selesai'
      })
    } catch (err) {
      await Swal.fire({
        title: 'Gagal',
        text: err instanceof Error ? err.message : 'Gagal mengganti dokumen.',
        icon: 'error'
      })
    } finally {
      setBusyDocId(null)
    }
  }

  const handleSubmitNewDocument = async () => {
    if (!newDocFile || !targetId) return

    setUploadingNew(true)
    try {
      const formData = new FormData()
      formData.append('file', newDocFile)
      formData.append('documentType', newDocType)
      if (newDocTitle.trim()) {
        formData.append('title', newDocTitle.trim())
      }

      const res = await fetch(
        `/api/admin/instructors/${encodeURIComponent(String(targetId))}/documents`,
        {
          method: 'POST',
          credentials: 'include',
          body: formData
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menambahkan dokumen.')
      }

      const d = json.data
      const docTypeCode = normalizeDocTypeCode(d?.documentType || newDocType)
      const created: InstructorDocument = {
        id: String(d.id),
        documentType: docTypeCode,
        name: d.title || newDocTitle.trim() || newDocFile.name,
        type: formatDocCategory(docTypeCode),
        fileName: d.fileName || newDocFile.name,
        fileSize: formatFileSize(d.fileSize ?? newDocFile.size),
        fileUrl: d.fileUrl,
        mimeType: d.mimeType || newDocFile.type,
        uploadedAt: d.createdAt || new Date().toISOString(),
        status: normalizeStatus(d.status),
        sensitive: docTypeCode === 'KTP'
      }

      setDocuments(current => [created, ...current])
      setAddOpen(false)
      setNewDocFile(null)
      setNewDocTitle('')
      await detailsState?.refetch?.()

      await Swal.fire({
        title: 'Dokumen Ditambahkan',
        text: `${created.name} berhasil diunggah.`,
        icon: 'success',
        confirmButtonText: 'Selesai'
      })
    } catch (err) {
      await Swal.fire({
        title: 'Gagal Mengunggah',
        text: err instanceof Error ? err.message : 'Gagal mengunggah dokumen.',
        icon: 'error'
      })
    } finally {
      setUploadingNew(false)
    }
  }

  return (
    <>
      <input
        ref={replaceFileInputRef}
        type='file'
        accept='.pdf,.jpg,.jpeg,.png,.webp'
        className='hidden'
        onChange={handleReplaceFileChange}
      />

      <Card>
        <CardContent className='flex flex-col gap-7'>
          {/* Header */}
          <div className='flex flex-wrap items-start justify-between gap-4'>
            <div className='flex items-center gap-4'>
              <CustomAvatar variant='rounded' skin='light' color='error' size={50}>
                <i className='tabler-files text-[1.5rem]' />
              </CustomAvatar>

              <div className='flex flex-col gap-1'>
                <Typography variant='h5'>Dokumen Pelatih</Typography>
                <Typography variant='body2' color='text.secondary'>
                  Kelola dokumen identitas, pendidikan, sertifikasi, dan dokumen pendukung.
                </Typography>
              </div>
            </div>

            <Chip
              label={`${documents.length} Dokumen`}
              size='small'
              variant='tonal'
              color='primary'
            />
          </div>

          {/* Summary */}
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
            <div className='flex items-center gap-3 rounded-lg border border-divider p-3'>
              <CustomAvatar variant='rounded' skin='light' color='primary' size={38}>
                <i className='tabler-files' />
              </CustomAvatar>

              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Total Dokumen
                </Typography>
                <Typography variant='h6' className='leading-tight'>
                  {documents.length}
                </Typography>
              </div>
            </div>

            <div className='flex items-center gap-3 rounded-lg border border-divider p-3'>
              <CustomAvatar variant='rounded' skin='light' color='success' size={38}>
                <i className='tabler-circle-check' />
              </CustomAvatar>

              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Terverifikasi
                </Typography>
                <Typography variant='h6' className='leading-tight'>
                  {verifiedCount}
                </Typography>
              </div>
            </div>

            <div className='flex items-center gap-3 rounded-lg border border-divider p-3'>
              <CustomAvatar
                variant='rounded'
                skin='light'
                color={rejectedCount > 0 ? 'error' : 'warning'}
                size={38}
              >
                <i className={rejectedCount > 0 ? 'tabler-circle-x' : 'tabler-clock'} />
              </CustomAvatar>

              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Perlu Tindakan
                </Typography>
                <Typography variant='h6' className='leading-tight'>
                  {pendingCount + rejectedCount}
                </Typography>
              </div>
            </div>
          </div>

          <Divider />

          {/* Document List */}
          {documents.length === 0 ? (
            <div className='flex flex-col items-center justify-center rounded-xl border border-dashed border-divider p-10 text-center gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='secondary' size={48}>
                <i className='tabler-file-off text-2xl' />
              </CustomAvatar>
              <Typography variant='subtitle1' className='font-medium'>
                Belum ada dokumen pelatih
              </Typography>
              <Typography variant='body2' color='text.secondary' className='max-w-md'>
                Dokumen identitas, pendidikan, sertifikasi, dan lampiran pendukung pelatih belum
                tersedia.
              </Typography>
              <Button
                variant='tonal'
                startIcon={<i className='tabler-plus' />}
                onClick={() => setAddOpen(true)}
              >
                Tambah Dokumen
              </Button>
            </div>
          ) : (
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              {documents.map(document => {
                const status = getStatus(document.status)
                const isBusy = busyDocId === document.id
                const isImage = document.mimeType?.startsWith('image/')

                return (
                  <div
                    key={document.id}
                    className='group rounded-xl border border-divider p-4 transition-all duration-300 hover:border-primary/30 hover:shadow-sm'
                  >
                    <div className='flex items-start gap-4'>
                      {/* Preview Thumbnail */}
                      <button
                        type='button'
                        onClick={() => openPreview(document)}
                        className='relative shrink-0 overflow-hidden rounded-lg border border-divider bg-actionHover cursor-pointer'
                        style={{ width: 76, height: 92 }}
                      >
                        <div className='absolute inset-0 bg-background p-2'>
                          <div className='flex flex-col gap-1'>
                            <div className='h-1.5 w-8 rounded bg-textDisabled/30' />
                            <div className='h-1 w-full rounded bg-textDisabled/20' />
                            <div className='h-1 w-10/12 rounded bg-textDisabled/20' />
                            <div className='mt-2 h-5 w-full rounded bg-textDisabled/10' />
                            <div className='mt-1 flex gap-1'>
                              <div className='h-8 w-6 rounded bg-textDisabled/15' />
                              <div className='flex flex-1 flex-col gap-1'>
                                <div className='h-1 rounded bg-textDisabled/20' />
                                <div className='h-1 rounded bg-textDisabled/20' />
                                <div className='h-1 w-2/3 rounded bg-textDisabled/20' />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div
                          className='absolute inset-0 bg-background/30'
                          style={{ backdropFilter: 'blur(5px)' }}
                        />

                        <div className='absolute inset-0 flex items-center justify-center'>
                          <div
                            className={`flex bs-9 is-9 items-center justify-center rounded-full shadow-sm ${
                              isImage ? 'bg-info/90' : 'bg-error/90'
                            }`}
                          >
                            <i
                              className={
                                isImage
                                  ? 'tabler-photo text-white'
                                  : 'tabler-file-type-pdf text-white'
                              }
                            />
                          </div>
                        </div>

                        <div className='absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition-opacity duration-200 group-hover:opacity-100'>
                          <i className='tabler-eye text-white text-lg' />
                        </div>
                      </button>

                      {/* Content */}
                      <div className='flex flex-1 min-is-0 flex-col gap-2'>
                        <div className='flex items-start justify-between gap-2'>
                          <div className='flex flex-col gap-0.5 min-is-0'>
                            <Typography variant='body1' className='font-medium truncate'>
                              {document.name}
                            </Typography>
                            <Typography variant='caption' color='text.secondary'>
                              {document.type}
                            </Typography>
                          </div>

                          <Chip
                            label={status.label}
                            color={status.color}
                            variant='tonal'
                            size='small'
                            icon={<i className={status.icon} />}
                          />
                        </div>

                        <Typography
                          variant='body2'
                          color='text.secondary'
                          noWrap
                          title={document.fileName}
                        >
                          {document.fileName}
                        </Typography>

                        <div className='flex flex-wrap items-center gap-x-2'>
                          <Typography variant='caption' color='text.secondary'>
                            {document.fileSize}
                          </Typography>
                          <span className='text-textDisabled'>•</span>
                          <Typography variant='caption' color='text.secondary'>
                            {formatDateLabel(document.uploadedAt)}
                          </Typography>
                        </div>

                        {document.status === 'rejected' && document.rejectionReason ? (
                          <Typography variant='caption' color='error.main' className='line-clamp-1'>
                            Alasan: {document.rejectionReason}
                          </Typography>
                        ) : null}
                      </div>

                      {/* Actions */}
                      <div className='flex items-center shrink-0'>
                        <Tooltip title='Lihat Dokumen'>
                          <IconButton
                            size='small'
                            disabled={isBusy}
                            onClick={() => openPreview(document)}
                          >
                            <i className='tabler-eye' />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title='Unduh Dokumen'>
                          <span>
                            <IconButton
                              size='small'
                              disabled={isBusy || !document.fileUrl}
                              component={document.fileUrl ? 'a' : 'button'}
                              href={document.fileUrl || undefined}
                              download={document.fileUrl ? document.fileName : undefined}
                              target={document.fileUrl ? '_blank' : undefined}
                              rel={document.fileUrl ? 'noopener noreferrer' : undefined}
                            >
                              <i className='tabler-download' />
                            </IconButton>
                          </span>
                        </Tooltip>

                        <OptionMenu
                          iconButtonProps={{ size: 'small', disabled: isBusy }}
                          options={[
                            {
                              text: 'Ganti Dokumen',
                              icon: 'tabler-upload',
                              menuItemProps: {
                                onClick: () => handleReplaceClick(document)
                              }
                            },
                            ...(document.status === 'pending'
                              ? [
                                {
                                  text: 'Verifikasi Dokumen',
                                  icon: 'tabler-circle-check',
                                  menuItemProps: {
                                    onClick: () => void handleVerify(document)
                                  }
                                },
                                {
                                  text: 'Tolak Dokumen',
                                  icon: 'tabler-circle-x',
                                  menuItemProps: {
                                    onClick: () => void handleReject(document)
                                  }
                                }
                              ]
                              : []),
                            ...(document.status === 'rejected'
                              ? [
                                {
                                  text: 'Verifikasi Ulang',
                                  icon: 'tabler-refresh',
                                  menuItemProps: {
                                    onClick: () => void handleVerify(document)
                                  }
                                }
                              ]
                              : []),
                            {
                              text: 'Hapus Dokumen',
                              icon: 'tabler-trash',
                              menuItemProps: {
                                onClick: () => void handleDelete(document)
                              }
                            }
                          ]}
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Security Notice */}
          <div className='rounded-lg border border-divider bg-actionHover p-4'>
            <div className='flex items-start gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='warning' size={38}>
                <i className='tabler-shield-lock' />
              </CustomAvatar>

              <div className='flex flex-col gap-1'>
                <Typography variant='body2' className='font-medium'>
                  Dokumen dilindungi
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Dokumen identitas dan berkas pribadi hanya dapat diakses oleh pengguna dengan hak
                  akses yang sesuai. Setiap tindakan pengelolaan dokumen dapat dicatat pada log
                  aktivitas.
                </Typography>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dialog Tambah Dokumen */}
      <Dialog
        open={addOpen}
        onClose={() => !uploadingNew && setAddOpen(false)}
        fullWidth
        maxWidth='xs'
      >
        <DialogTitle>Tambah Dokumen Pelatih</DialogTitle>
        <DialogContent className='flex flex-col gap-4 pt-3'>
          <FormControl fullWidth size='small'>
            <InputLabel>Jenis Dokumen</InputLabel>
            <Select
              label='Jenis Dokumen'
              value={newDocType}
              onChange={e => setNewDocType(e.target.value as DocumentTypeCode)}
            >
              {DOCUMENT_TYPE_OPTIONS.map(opt => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            size='small'
            label='Judul Dokumen (Opsional)'
            placeholder='Kosongkan untuk judul standar'
            value={newDocTitle}
            onChange={e => setNewDocTitle(e.target.value)}
            fullWidth
          />

          <Button
            component='label'
            variant='outlined'
            startIcon={<i className='tabler-upload' />}
            fullWidth
          >
            {newDocFile ? newDocFile.name : 'Pilih File (PDF / JPG / PNG / WebP, maks 5 MB)'}
            <input
              type='file'
              accept='.pdf,.jpg,.jpeg,.png,.webp'
              hidden
              onChange={e => setNewDocFile(e.target.files?.[0] || null)}
            />
          </Button>
        </DialogContent>
        <DialogActions>
          <Button disabled={uploadingNew} onClick={() => setAddOpen(false)}>
            Batal
          </Button>
          <Button
            variant='contained'
            disabled={!newDocFile || uploadingNew}
            onClick={() => void handleSubmitNewDocument()}
          >
            {uploadingNew ? 'Mengunggah...' : 'Simpan Dokumen'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog
        open={Boolean(previewDocument)}
        onClose={() => setPreviewDocument(null)}
        fullWidth
        maxWidth='md'
      >
        <DialogTitle className='flex items-center justify-between gap-4'>
          <div className='flex flex-col gap-1 min-is-0'>
            <Typography variant='h5'>{previewDocument?.name}</Typography>
            <Typography variant='body2' color='text.secondary'>
              {previewDocument?.fileName}
            </Typography>
          </div>

          <IconButton onClick={() => setPreviewDocument(null)}>
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>

        <DialogContent>
          {previewDocument?.fileUrl && (!previewDocument.sensitive || revealSensitive) ? (
            <div className='min-h-[520px] overflow-hidden rounded-xl border border-divider bg-actionHover'>
              {previewDocument.mimeType?.startsWith('image/') ? (
                <img
                  src={previewDocument.fileUrl}
                  alt={previewDocument.name}
                  className='h-full max-h-[640px] w-full object-contain bg-background'
                />
              ) : (
                <iframe
                  src={previewDocument.fileUrl}
                  title={previewDocument.name}
                  className='h-[540px] w-full border-0 bg-background'
                />
              )}
            </div>
          ) : (
            <div className='relative min-h-[520px] overflow-hidden rounded-xl border border-divider bg-actionHover'>
              <div className='absolute inset-6 rounded-lg bg-background p-8 shadow-sm'>
                <div className='flex flex-col gap-4'>
                  <div className='h-5 w-48 rounded bg-textDisabled/20' />
                  <div className='h-2 w-full rounded bg-textDisabled/10' />
                  <div className='h-2 w-11/12 rounded bg-textDisabled/10' />

                  <div className='grid grid-cols-3 gap-4 mt-4'>
                    <div className='h-28 rounded bg-textDisabled/10' />
                    <div className='col-span-2 flex flex-col gap-3'>
                      <div className='h-3 rounded bg-textDisabled/15' />
                      <div className='h-3 rounded bg-textDisabled/10' />
                      <div className='h-3 w-10/12 rounded bg-textDisabled/10' />
                      <div className='h-3 w-8/12 rounded bg-textDisabled/10' />
                    </div>
                  </div>
                </div>
              </div>

              <div
                className='absolute inset-0 bg-background/35'
                style={{ backdropFilter: 'blur(8px)' }}
              />

              <div className='absolute inset-0 flex items-center justify-center'>
                <div className='flex flex-col items-center text-center gap-3 max-is-[320px]'>
                  <CustomAvatar variant='rounded' skin='light' color='warning' size={54}>
                    <i className='tabler-lock text-2xl' />
                  </CustomAvatar>

                  <Typography variant='h6'>Preview Dilindungi</Typography>

                  <Typography variant='body2' color='text.secondary'>
                    Preview dokumen disamarkan untuk melindungi informasi sensitif.
                  </Typography>

                  {previewDocument?.fileUrl ? (
                    <Button
                      variant='tonal'
                      color='warning'
                      size='small'
                      startIcon={<i className='tabler-eye' />}
                      onClick={() => setRevealSensitive(true)}
                    >
                      Tampilkan Dokumen
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

export default DocumentCard
