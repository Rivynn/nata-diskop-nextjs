'use client'

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Divider from '@mui/material/Divider'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import TextField from '@mui/material/TextField'

import Swal from 'sweetalert2'

import CustomAvatar from '@core/components/mui/Avatar'
import OptionMenu from '@core/components/option-menu'
import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

import tableStyles from '@core/styles/table.module.css'

type Props = {
  instructorId?: string
  detailsState?: UseInstructorDetailsReturn
}

type CertDocType = 'KOMPETENSI' | 'PELATIHAN'

type CertificationItem = {
  id: string
  documentType: CertDocType
  name: string
  issuer: string
  certificateNumber: string
  issuedAt: string
  expiresAt: string | null
  status: 'active' | 'expired'
  evidence: {
    fileName: string
    fileSize: string
    fileUrl?: string
    mimeType?: string
    fileType: 'pdf' | 'image'
    uploadedAt: string
  } | null
}

const formatFileSize = (size?: number | string | null) => {
  if (typeof size === 'string' && size.trim()) return size
  if (typeof size !== 'number' || Number.isNaN(size) || size <= 0) return '-'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

const formatDate = (date: string | null) => {
  if (!date) return 'Tidak memiliki masa berlaku'
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return date
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

const CertificationListTable = ({ instructorId, detailsState }: Props) => {
  const mappedCerts = useMemo((): CertificationItem[] => {
    const detail = detailsState?.detail
    const docs = Array.isArray(detail?.documents) ? detail.documents : []

    const certDocs = docs.filter((d: { documentType?: string; key?: string }) => {
      const t = (d.documentType || d.key || '').toUpperCase()
      return t === 'KOMPETENSI' || t === 'PELATIHAN'
    })

    return certDocs.map(
      (
        doc: {
          id?: string | number
          documentType?: string
          key?: string
          title?: string
          name?: string
          issuer?: string
          certificateNumber?: string
          issuedAt?: string
          expiresAt?: string | null
          createdAt?: string
          fileName?: string
          fileSize?: number | string | null
          fileUrl?: string
          mimeType?: string
          fileType?: string
        },
        idx: number
      ): CertificationItem => {
        const docType: CertDocType =
          (doc.documentType || doc.key || '').toUpperCase() === 'PELATIHAN'
            ? 'PELATIHAN'
            : 'KOMPETENSI'

        const mime = doc.mimeType || doc.fileType || ''
        const isExpired = doc.expiresAt ? new Date(doc.expiresAt) < new Date() : false
        const uploadedAt = doc.issuedAt || doc.createdAt || ''

        return {
          id: String(doc.id ?? `cert-${idx}`),
          documentType: docType,
          name:
            doc.title ||
            doc.name ||
            (docType === 'PELATIHAN' ? 'Sertifikat Pelatihan' : 'Sertifikat Kompetensi'),
          issuer:
            doc.issuer ||
            (docType === 'PELATIHAN' ? 'Lembaga Pelatihan' : 'Lembaga Sertifikasi Profesi'),
          certificateNumber: doc.certificateNumber || '-',
          issuedAt: uploadedAt,
          expiresAt: doc.expiresAt || null,
          status: isExpired ? 'expired' : 'active',
          evidence: doc.fileName
            ? {
              fileName: doc.fileName,
              fileSize: formatFileSize(doc.fileSize),
              fileUrl: doc.fileUrl,
              mimeType: mime,
              fileType: mime.startsWith('image/') ? 'image' : 'pdf',
              uploadedAt
            }
            : null
        }
      }
    )
  }, [detailsState?.detail])

  const [data, setData] = useState<CertificationItem[]>(mappedCerts)
  const [preview, setPreview] = useState<CertificationItem | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  // Modal Tambah Sertifikasi
  const [addOpen, setAddOpen] = useState(false)
  const [certType, setCertType] = useState<CertDocType>('KOMPETENSI')
  const [certTitle, setCertTitle] = useState('')
  const [certFile, setCertFile] = useState<File | null>(null)
  const [savingCert, setSavingCert] = useState(false)

  // Modal Edit Judul Sertifikasi
  const [editItem, setEditItem] = useState<CertificationItem | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  const replaceInputRef = useRef<HTMLInputElement | null>(null)
  const replacingItemRef = useRef<CertificationItem | null>(null)

  useEffect(() => {
    setData(mappedCerts)
  }, [mappedCerts])

  const targetId = instructorId || detailsState?.detail?.id

  const activeCount = data.filter(item => item.status === 'active').length
  const expiredCount = data.filter(item => item.status === 'expired').length

  const handleOpenAdd = () => {
    setCertType('KOMPETENSI')
    setCertTitle('')
    setCertFile(null)
    setAddOpen(true)
  }

  const handleCreateCertification = async () => {
    if (!certFile || !targetId) return

    setSavingCert(true)
    try {
      const formData = new FormData()
      formData.append('file', certFile)
      formData.append('documentType', certType)
      const finalTitle =
        certTitle.trim() ||
        (certType === 'PELATIHAN' ? 'Sertifikat Pelatihan' : 'Sertifikat Kompetensi')
      formData.append('title', finalTitle)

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
        throw new Error(json?.message || 'Gagal menambahkan sertifikasi.')
      }

      setAddOpen(false)
      setCertTitle('')
      setCertFile(null)
      await detailsState?.refetch?.()

      await Swal.fire({
        title: 'Sertifikasi Ditambahkan',
        text: `${finalTitle} berhasil disimpan.`,
        icon: 'success',
        confirmButtonText: 'Selesai'
      })
    } catch (err) {
      await Swal.fire({
        title: 'Gagal',
        text: err instanceof Error ? err.message : 'Gagal menambahkan sertifikasi.',
        icon: 'error'
      })
    } finally {
      setSavingCert(false)
    }
  }

  const handleOpenEdit = (item: CertificationItem) => {
    setEditItem(item)
    setEditTitle(item.name)
  }

  const handleSaveEdit = async () => {
    if (!editItem || !targetId || !editTitle.trim()) return

    setSavingEdit(true)
    try {
      const res = await fetch(
        `/api/admin/instructors/${encodeURIComponent(String(targetId))}/documents/${encodeURIComponent(editItem.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ title: editTitle.trim() })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memperbarui sertifikasi.')
      }

      setData(current =>
        current.map(row => (row.id === editItem.id ? { ...row, name: editTitle.trim() } : row))
      )
      setEditItem(null)
      await detailsState?.refetch?.()

      await Swal.fire({
        title: 'Diperbarui',
        text: 'Data sertifikasi berhasil diperbarui.',
        icon: 'success',
        confirmButtonText: 'Selesai'
      })
    } catch (err) {
      await Swal.fire({
        title: 'Gagal',
        text: err instanceof Error ? err.message : 'Gagal memperbarui sertifikasi.',
        icon: 'error'
      })
    } finally {
      setSavingEdit(false)
    }
  }

  const handleReplaceEvidence = (item: CertificationItem) => {
    replacingItemRef.current = item
    replaceInputRef.current?.click()
  }

  const handleReplaceFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    const currentItem = replacingItemRef.current
    event.target.value = ''
    replacingItemRef.current = null

    if (!file || !currentItem || !targetId) return

    setBusyId(currentItem.id)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch(
        `/api/admin/instructors/${encodeURIComponent(String(targetId))}/documents/${encodeURIComponent(currentItem.id)}`,
        {
          method: 'PUT',
          credentials: 'include',
          body: formData
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal mengganti bukti sertifikat.')
      }

      await detailsState?.refetch?.()

      await Swal.fire({
        title: 'Bukti Diperbarui',
        text: 'Bukti sertifikat berhasil diperbarui.',
        icon: 'success',
        confirmButtonText: 'Selesai'
      })
    } catch (err) {
      await Swal.fire({
        title: 'Gagal',
        text: err instanceof Error ? err.message : 'Gagal mengganti bukti sertifikat.',
        icon: 'error'
      })
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (item: CertificationItem) => {
    const result = await Swal.fire({
      title: 'Hapus Sertifikasi?',
      html: `
        <div style="text-align:center">
          <div style="font-weight:600;margin-bottom:6px">${item.name}</div>
          <div style="font-size:13px;color:#6b7280">
            Data sertifikasi dan bukti dokumennya akan dihapus dari profil pelatih.
          </div>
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

    setBusyId(item.id)
    try {
      const res = await fetch(
        `/api/admin/instructors/${encodeURIComponent(String(targetId))}/documents/${encodeURIComponent(item.id)}`,
        { method: 'DELETE', credentials: 'include' }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menghapus sertifikasi.')
      }

      setData(current => current.filter(row => row.id !== item.id))
      setPreview(current => (current?.id === item.id ? null : current))
      await detailsState?.refetch?.()

      await Swal.fire({
        title: 'Sertifikasi Dihapus',
        text: `${item.name} berhasil dihapus.`,
        icon: 'success',
        confirmButtonText: 'Selesai'
      })
    } catch (err) {
      await Swal.fire({
        title: 'Gagal',
        text: err instanceof Error ? err.message : 'Gagal menghapus sertifikasi.',
        icon: 'error'
      })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <input
        ref={replaceInputRef}
        type='file'
        accept='.pdf,.jpg,.jpeg,.png,.webp'
        className='hidden'
        onChange={handleReplaceFileChange}
      />

      <Card>
        <CardContent className='flex flex-col gap-6'>
          <div className='flex flex-wrap items-start justify-between gap-4'>
            <div className='flex items-center gap-4'>
              <CustomAvatar variant='rounded' skin='light' color='warning' size={48}>
                <i className='tabler-certificate text-[1.5rem]' />
              </CustomAvatar>

              <div className='flex flex-col gap-1'>
                <div className='flex items-center gap-2 flex-wrap'>
                  <Typography variant='h5'>Sertifikasi</Typography>
                  <Chip
                    label={`${data.length} Sertifikasi`}
                    size='small'
                    color='primary'
                    variant='tonal'
                  />
                </div>

                <Typography variant='body2' color='text.secondary'>
                  Sertifikasi dan kompetensi yang dimiliki oleh pelatih beserta bukti dokumen
                  pendukungnya.
                </Typography>
              </div>
            </div>

            <Button
              variant='contained'
              startIcon={<i className='tabler-plus' />}
              onClick={handleOpenAdd}
            >
              Tambah Sertifikasi
            </Button>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
            <div className='flex items-center gap-3 rounded-lg border border-divider p-3'>
              <CustomAvatar variant='rounded' skin='light' color='primary' size={38}>
                <i className='tabler-certificate' />
              </CustomAvatar>
              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Total Sertifikasi
                </Typography>
                <Typography variant='h6' className='leading-tight'>
                  {data.length}
                </Typography>
              </div>
            </div>

            <div className='flex items-center gap-3 rounded-lg border border-divider p-3'>
              <CustomAvatar variant='rounded' skin='light' color='success' size={38}>
                <i className='tabler-circle-check' />
              </CustomAvatar>
              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Masih Berlaku
                </Typography>
                <Typography variant='h6' className='leading-tight'>
                  {activeCount}
                </Typography>
              </div>
            </div>

            <div className='flex items-center gap-3 rounded-lg border border-divider p-3'>
              <CustomAvatar variant='rounded' skin='light' color='error' size={38}>
                <i className='tabler-clock-x' />
              </CustomAvatar>
              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Kedaluwarsa
                </Typography>
                <Typography variant='h6' className='leading-tight'>
                  {expiredCount}
                </Typography>
              </div>
            </div>
          </div>
        </CardContent>

        <Divider />

        {data.length > 0 ? (
          <div className='overflow-x-auto'>
            <table className={tableStyles.table}>
              <thead>
              <tr>
                <th>Sertifikasi</th>
                <th>Jenis / Penerbit</th>
                <th>Nomor Sertifikat</th>
                <th>Diterbitkan</th>
                <th>Berlaku Sampai</th>
                <th>Bukti</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
              </thead>

              <tbody>
              {data.map(item => {
                const isBusy = busyId === item.id

                return (
                  <tr key={item.id}>
                    <td>
                      <div className='flex items-center gap-3'>
                        <CustomAvatar variant='rounded' skin='light' color='warning' size={40}>
                          <i className='tabler-award' />
                        </CustomAvatar>

                        <div className='flex flex-col gap-0.5'>
                          <Typography className='font-medium'>{item.name}</Typography>
                          <Typography variant='caption' color='text.secondary'>
                            {item.documentType === 'PELATIHAN'
                              ? 'Sertifikat pelatihan'
                              : 'Sertifikat kompetensi'}
                          </Typography>
                        </div>
                      </div>
                    </td>

                    <td>
                      <Typography variant='body2'>{item.issuer}</Typography>
                    </td>

                    <td>
                      <Typography variant='body2' className='font-medium'>
                        {item.certificateNumber}
                      </Typography>
                    </td>

                    <td>
                      <Typography variant='body2'>{formatDate(item.issuedAt)}</Typography>
                    </td>

                    <td>
                      <Typography
                        variant='body2'
                        color={item.status === 'expired' ? 'error.main' : 'text.primary'}
                      >
                        {formatDate(item.expiresAt)}
                      </Typography>
                    </td>

                    <td>
                      {item.evidence ? (
                        <div className='flex items-center gap-2 min-w-[220px]'>
                          <CustomAvatar
                            variant='rounded'
                            skin='light'
                            color={item.evidence.fileType === 'image' ? 'info' : 'error'}
                            size={34}
                          >
                            <i
                              className={
                                item.evidence.fileType === 'image'
                                  ? 'tabler-photo'
                                  : 'tabler-file-type-pdf'
                              }
                            />
                          </CustomAvatar>

                          <div className='flex flex-col min-w-0'>
                            <Typography
                              variant='body2'
                              className='font-medium truncate max-w-[170px]'
                              title={item.evidence.fileName}
                            >
                              {item.evidence.fileName}
                            </Typography>
                            <Typography variant='caption' color='text.secondary'>
                              {item.evidence.fileSize}
                            </Typography>
                          </div>

                          <Tooltip title='Lihat Bukti'>
                            <IconButton size='small' onClick={() => setPreview(item)}>
                              <i className='tabler-eye' />
                            </IconButton>
                          </Tooltip>
                        </div>
                      ) : (
                        <Chip label='Belum Ada Bukti' size='small' color='warning' variant='tonal' />
                      )}
                    </td>

                    <td>
                      <Chip
                        label={item.status === 'active' ? 'Aktif' : 'Kedaluwarsa'}
                        color={item.status === 'active' ? 'success' : 'error'}
                        variant='tonal'
                        size='small'
                        icon={
                          <i
                            className={
                              item.status === 'active'
                                ? 'tabler-circle-check'
                                : 'tabler-clock-x'
                            }
                          />
                        }
                      />
                    </td>

                    <td>
                      <div className='flex items-center gap-1'>
                        <Tooltip title='Lihat Bukti'>
                            <span>
                              <IconButton
                                size='small'
                                disabled={!item.evidence || isBusy}
                                onClick={() => setPreview(item)}
                              >
                                <i className='tabler-eye' />
                              </IconButton>
                            </span>
                        </Tooltip>

                        <Tooltip title='Unduh Bukti'>
                            <span>
                              <IconButton
                                size='small'
                                disabled={!item.evidence?.fileUrl || isBusy}
                                component={item.evidence?.fileUrl ? 'a' : 'button'}
                                href={item.evidence?.fileUrl || undefined}
                                download={item.evidence?.fileUrl ? item.evidence.fileName : undefined}
                                target={item.evidence?.fileUrl ? '_blank' : undefined}
                                rel={item.evidence?.fileUrl ? 'noopener noreferrer' : undefined}
                              >
                                <i className='tabler-download' />
                              </IconButton>
                            </span>
                        </Tooltip>

                        <OptionMenu
                          iconButtonProps={{ size: 'small', disabled: isBusy }}
                          options={[
                            {
                              text: 'Lihat Bukti',
                              icon: 'tabler-file-search',
                              menuItemProps: {
                                disabled: !item.evidence,
                                onClick: () => setPreview(item)
                              }
                            },
                            {
                              text: 'Ganti Bukti',
                              icon: 'tabler-upload',
                              menuItemProps: {
                                onClick: () => handleReplaceEvidence(item)
                              }
                            },
                            {
                              text: 'Edit Judul',
                              icon: 'tabler-edit',
                              menuItemProps: {
                                onClick: () => handleOpenEdit(item)
                              }
                            },
                            {
                              text: 'Hapus Sertifikasi',
                              icon: 'tabler-trash',
                              menuItemProps: {
                                onClick: () => void handleDelete(item)
                              }
                            }
                          ]}
                        />
                      </div>
                    </td>
                  </tr>
                )
              })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className='flex flex-col items-center justify-center gap-3 p-12'>
            <CustomAvatar variant='rounded' skin='light' color='secondary' size={56}>
              <i className='tabler-certificate text-2xl' />
            </CustomAvatar>
            <Typography variant='h6'>Belum Ada Sertifikasi</Typography>
            <Typography variant='body2' color='text.secondary' className='text-center'>
              Belum ada sertifikat kompetensi atau pelatihan yang tersimpan pada profil pelatih.
            </Typography>
            <Button
              variant='contained'
              startIcon={<i className='tabler-plus' />}
              onClick={handleOpenAdd}
            >
              Tambah Sertifikasi
            </Button>
          </div>
        )}
      </Card>

      {/* Dialog Tambah Sertifikasi */}
      <Dialog
        open={addOpen}
        onClose={() => !savingCert && setAddOpen(false)}
        fullWidth
        maxWidth='xs'
      >
        <DialogTitle>Tambah Sertifikasi</DialogTitle>
        <DialogContent className='flex flex-col gap-4 pt-3'>
          <FormControl fullWidth size='small'>
            <InputLabel>Jenis Sertifikat</InputLabel>
            <Select
              label='Jenis Sertifikat'
              value={certType}
              onChange={e => setCertType(e.target.value as CertDocType)}
            >
              <MenuItem value='KOMPETENSI'>Sertifikat Kompetensi</MenuItem>
              <MenuItem value='PELATIHAN'>Sertifikat Pelatihan</MenuItem>
            </Select>
          </FormControl>

          <TextField
            size='small'
            label='Nama / Judul Sertifikat'
            placeholder='Contoh: Junior Web Developer'
            value={certTitle}
            onChange={e => setCertTitle(e.target.value)}
            fullWidth
          />

          <Button
            component='label'
            variant='outlined'
            startIcon={<i className='tabler-upload' />}
            fullWidth
          >
            {certFile ? certFile.name : 'Pilih File Bukti (PDF / JPG / PNG, maks 5 MB)'}
            <input
              type='file'
              accept='.pdf,.jpg,.jpeg,.png,.webp'
              hidden
              onChange={e => setCertFile(e.target.files?.[0] || null)}
            />
          </Button>
        </DialogContent>
        <DialogActions>
          <Button disabled={savingCert} onClick={() => setAddOpen(false)}>
            Batal
          </Button>
          <Button
            variant='contained'
            disabled={!certFile || savingCert}
            onClick={() => void handleCreateCertification()}
          >
            {savingCert ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Edit Judul */}
      <Dialog
        open={Boolean(editItem)}
        onClose={() => !savingEdit && setEditItem(null)}
        fullWidth
        maxWidth='xs'
      >
        <DialogTitle>Edit Sertifikasi</DialogTitle>
        <DialogContent className='pt-3'>
          <TextField
            size='small'
            label='Nama / Judul Sertifikat'
            value={editTitle}
            onChange={e => setEditTitle(e.target.value)}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button disabled={savingEdit} onClick={() => setEditItem(null)}>
            Batal
          </Button>
          <Button
            variant='contained'
            disabled={!editTitle.trim() || savingEdit}
            onClick={() => void handleSaveEdit()}
          >
            {savingEdit ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Evidence Preview Dialog */}
      <Dialog
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        fullWidth
        maxWidth='md'
      >
        <DialogTitle className='flex items-center justify-between gap-4'>
          <div className='flex flex-col gap-1'>
            <Typography variant='h5'>Bukti Sertifikasi</Typography>
            <Typography variant='body2' color='text.secondary'>
              {preview?.name}
            </Typography>
          </div>

          <IconButton onClick={() => setPreview(null)}>
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>

        <DialogContent>
          {preview?.evidence?.fileUrl ? (
            <div className='overflow-hidden rounded-xl border border-divider bg-actionHover min-h-[520px]'>
              {preview.evidence.fileType === 'image' ? (
                <img
                  src={preview.evidence.fileUrl}
                  alt={preview.name}
                  className='h-full max-h-[620px] w-full object-contain bg-background'
                />
              ) : (
                <iframe
                  src={preview.evidence.fileUrl}
                  title={preview.name}
                  className='h-[520px] w-full border-0 bg-background'
                />
              )}
            </div>
          ) : (
            <div className='relative overflow-hidden rounded-xl border border-divider bg-actionHover min-h-[420px]'>
              <div className='absolute inset-0 flex items-center justify-center p-6'>
                <div className='flex flex-col items-center text-center gap-3 max-is-[340px]'>
                  <CustomAvatar variant='rounded' skin='light' color='warning' size={56}>
                    <i className='tabler-file-off text-2xl' />
                  </CustomAvatar>
                  <Typography variant='h6'>File Bukti Tidak Tersedia</Typography>
                  <Typography variant='body2' color='text.secondary'>
                    URL berkas sertifikat belum tersimpan di server.
                  </Typography>
                  {preview?.evidence?.fileName ? (
                    <Chip
                      label={preview.evidence.fileName}
                      size='small'
                      variant='tonal'
                      color='error'
                      icon={<i className='tabler-file-type-pdf' />}
                    />
                  ) : null}
                </div>
              </div>
            </div>
          )}

          {preview?.evidence && (
            <div className='mt-4 rounded-lg border border-divider p-4'>
              <div className='flex flex-wrap items-center justify-between gap-4'>
                <div className='flex items-center gap-3'>
                  <CustomAvatar variant='rounded' skin='light' color='error'>
                    <i className='tabler-file-type-pdf' />
                  </CustomAvatar>

                  <div className='flex flex-col'>
                    <Typography className='font-medium'>{preview.evidence.fileName}</Typography>
                    <Typography variant='caption' color='text.secondary'>
                      {preview.evidence.fileSize} • Diunggah {formatDate(preview.evidence.uploadedAt)}
                    </Typography>
                  </div>
                </div>

                <Button
                  variant='outlined'
                  disabled={!preview.evidence.fileUrl}
                  component={preview.evidence.fileUrl ? 'a' : 'button'}
                  href={preview.evidence.fileUrl || undefined}
                  download={preview.evidence.fileUrl ? preview.evidence.fileName : undefined}
                  target={preview.evidence.fileUrl ? '_blank' : undefined}
                  rel={preview.evidence.fileUrl ? 'noopener noreferrer' : undefined}
                  startIcon={<i className='tabler-download' />}
                >
                  Unduh
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

export default CertificationListTable
