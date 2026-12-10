'use client'

import { useEffect, useMemo, useState } from 'react'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Tooltip from '@mui/material/Tooltip'

import { useDropzone } from 'react-dropzone'

import CustomAvatar from '@core/components/mui/Avatar'
import {
  PARTICIPANT_DOC_SLOTS,
  PARTICIPANT_MAX_DOC_SIZE,
  type ParticipantDocSlot,
  type UseParticipantProfileFormReturn
} from '@/hooks/participant/useParticipantProfileForm'

type Props = {
  form: UseParticipantProfileFormReturn
}

const ACCEPTED_FILE_TYPES = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png']
}

const formatFileSize = (size: number) => {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

const getFileExtension = (fileName: string) => {
  const extension = fileName.split('.').pop()
  return extension?.toUpperCase() || 'FILE'
}

/* ============================================================
   DOCUMENT DROPZONE
============================================================ */

const DocumentDropzone = ({
                            title,
                            description,
                            icon,
                            color,
                            existingDocument,
                            onFileSelected,
                            onRemove,
                            onPreview
                          }: {
  title: string
  description: string
  icon: string
  color: 'primary' | 'info' | 'success'
  existingDocument?: ParticipantDocSlot
  onFileSelected: (file: File) => void
  onRemove: () => void
  onPreview: () => void
}) => {
  const [error, setError] = useState('')

  const handleDrop = (files: File[]) => {
    setError('')
    if (!files.length) return

    const file = files[0]
    if (file.size > PARTICIPANT_MAX_DOC_SIZE) {
      setError('Ukuran file maksimal 5 MB.')
      return
    }

    onFileSelected(file)
  }

  const handleRejected = () => {
    setError('Format file harus PDF, JPG, JPEG, atau PNG.')
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    multiple: false,
    maxSize: PARTICIPANT_MAX_DOC_SIZE,
    accept: ACCEPTED_FILE_TYPES,
    onDrop: handleDrop,
    onDropRejected: handleRejected
  })

  const thumbnailUrl = useMemo(() => {
    if (!existingDocument) return null
    if (existingDocument.file && existingDocument.file.type.startsWith('image/')) {
      return URL.createObjectURL(existingDocument.file)
    }
    if (existingDocument.fileUrl && existingDocument.fileType.startsWith('image/')) {
      return existingDocument.fileUrl
    }
    return null
  }, [existingDocument])

  useEffect(() => {
    return () => {
      if (thumbnailUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(thumbnailUrl)
      }
    }
  }, [thumbnailUrl])

  return (
    <div className='rounded-lg border overflow-hidden'>
      {/* Document Header */}
      <div className='flex items-start gap-3 p-3 bg-actionHover/40'>
        <CustomAvatar variant='rounded' skin='light' color={color} size={36}>
          <i className={`${icon} text-lg`} />
        </CustomAvatar>

        <div className='min-is-0 flex-1'>
          <div className='flex items-center justify-between gap-2'>
            <Typography variant='body2' className='font-semibold'>
              {title}
            </Typography>

            <Typography variant='caption' color='text.disabled' className='whitespace-nowrap'>
              optional
            </Typography>
          </div>

          <Typography variant='caption' color='text.secondary'>
            {description}
          </Typography>
        </div>
      </div>

      <Divider />

      {/* Existing / Uploaded File */}
      {existingDocument ? (
        <div className='p-3'>
          <div className='flex items-center gap-3'>
            <div className='relative shrink-0 cursor-pointer' onClick={onPreview}>
              {thumbnailUrl ? (
                <img
                  src={thumbnailUrl}
                  alt={existingDocument.fileName}
                  className='bs-12 is-12 object-cover rounded'
                />
              ) : (
                <CustomAvatar variant='rounded' skin='light' color='error' size={48}>
                  <i className='tabler-file-type-pdf text-xl' />
                </CustomAvatar>
              )}
            </div>

            <div className='min-is-0 flex-1'>
              <Typography
                variant='body2'
                className='font-medium truncate'
                title={existingDocument.fileName}
              >
                {existingDocument.fileName}
              </Typography>

              <div className='flex items-center gap-1.5 mt-0.5'>
                <Typography variant='caption' color='text.secondary'>
                  {formatFileSize(existingDocument.fileSize)}
                </Typography>

                <span className='text-textDisabled'>•</span>

                <Typography variant='caption' color='text.secondary'>
                  {getFileExtension(existingDocument.fileName)}
                </Typography>
              </div>

              <Chip
                size='small'
                variant='tonal'
                color={existingDocument.existing ? 'success' : 'primary'}
                icon={
                  <i
                    className={
                      existingDocument.existing ? 'tabler-circle-check' : 'tabler-file-upload'
                    }
                  />
                }
                label={existingDocument.existing ? 'Tersimpan' : 'Dokumen Baru'}
                className='mt-1'
              />
            </div>

            <div className='flex items-center shrink-0'>
              <Tooltip title='Lihat dokumen'>
                <IconButton size='small' onClick={onPreview}>
                  <i className='tabler-eye text-lg' />
                </IconButton>
              </Tooltip>

              <Tooltip title='Ganti dokumen'>
                <div>
                  <IconButton size='small' {...getRootProps()}>
                    <input {...getInputProps()} />
                    <i className='tabler-replace text-lg' />
                  </IconButton>
                </div>
              </Tooltip>

              <Tooltip title='Hapus dokumen'>
                <IconButton size='small' color='error' onClick={onRemove}>
                  <i className='tabler-trash text-lg' />
                </IconButton>
              </Tooltip>
            </div>
          </div>

          {error && (
            <Typography variant='caption' color='error' className='block mt-2'>
              {error}
            </Typography>
          )}
        </div>
      ) : (
        <div className='p-3'>
          <div
            {...getRootProps({
              className: `
                flex flex-col items-center justify-center
                text-center rounded-lg border border-dashed
                cursor-pointer
                transition-all duration-200
                px-3 py-5
                ${
                isDragActive
                  ? 'border-primary bg-primary/5'
                  : 'border-divider hover:border-primary hover:bg-primary/5'
              }
              `
            })}
          >
            <input {...getInputProps()} />

            <CustomAvatar variant='rounded' skin='light' color={color} size={38}>
              <i className='tabler-cloud-upload text-lg' />
            </CustomAvatar>

            <Typography variant='body2' className='font-medium mt-2'>
              {isDragActive ? 'Lepaskan file di sini' : 'Unggah dokumen'}
            </Typography>

            <Typography variant='caption' color='text.secondary' className='mt-0.5'>
              Klik atau tarik file ke sini
            </Typography>

            <Typography variant='caption' color='text.disabled' className='mt-1'>
              PDF, JPG, PNG · Maks. 5 MB
            </Typography>
          </div>

          {error && (
            <Typography variant='caption' color='error' className='block mt-2'>
              {error}
            </Typography>
          )}
        </div>
      )}
    </div>
  )
}

/* ============================================================
   MAIN COMPONENT
============================================================ */

const ParticipantDocumentsCard = ({ form }: Props) => {
  const {
    documents,
    additionalDocuments,
    previewDoc,
    setPreviewDoc,
    additionalError,
    handleSelectDocSlot,
    handleRemoveDocSlot,
    handleAddAdditionalDocs,
    handleRemoveAdditionalDoc
  } = form

  const {
    getRootProps: getAdditionalRootProps,
    getInputProps: getAdditionalInputProps,
    isDragActive: isAdditionalDragActive
  } = useDropzone({
    multiple: true,
    maxSize: PARTICIPANT_MAX_DOC_SIZE,
    accept: ACCEPTED_FILE_TYPES,
    onDrop: handleAddAdditionalDocs
  })

  const previewUrl = useMemo(() => {
    if (!previewDoc) return null
    if (previewDoc.file) return URL.createObjectURL(previewDoc.file)
    if (previewDoc.fileUrl) return previewDoc.fileUrl
    return null
  }, [previewDoc])

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const totalDocuments = Object.keys(documents).length + additionalDocuments.length

  return (
    <>
      <Card>
        <CardHeader
          avatar={
            <CustomAvatar variant='rounded' skin='light' color='primary'>
              <i className='tabler-files text-xl' />
            </CustomAvatar>
          }
          title='Dokumen Peserta'
          subheader='Kelola dokumen identitas dan berkas pendukung peserta.'
        />

        <CardContent>
          {/* Summary */}
          <div className='flex items-center justify-between gap-3 p-3 rounded-lg bg-actionHover/50 border mbe-4'>
            <div className='flex items-center gap-2'>
              <i className='tabler-folder-check text-textSecondary' />

              <div>
                <Typography variant='body2' className='font-medium'>
                  Dokumen pendukung
                </Typography>

                <Typography variant='caption' color='text.secondary'>
                  {totalDocuments} dokumen ditambahkan
                </Typography>
              </div>
            </div>

            <Chip size='small' label={`${totalDocuments} File`} variant='tonal' color='primary' />
          </div>

          {/* DOCUMENT SLOTS */}
          <div className='flex flex-col gap-3'>
            {PARTICIPANT_DOC_SLOTS.map(slot => (
              <DocumentDropzone
                key={slot.key}
                title={slot.title}
                description={slot.description}
                icon={slot.icon}
                color={slot.color}
                existingDocument={documents[slot.key]}
                onFileSelected={file => handleSelectDocSlot(slot.key, file)}
                onRemove={() => handleRemoveDocSlot(slot.key)}
                onPreview={() => {
                  const selected = documents[slot.key]
                  if (selected) setPreviewDoc(selected)
                }}
              />
            ))}
          </div>

          {/* ADDITIONAL DOCUMENTS */}
          <div className='mt-4'>
            <div className='flex items-center gap-2 mbe-2'>
              <i className='tabler-paperclip text-textSecondary' />

              <Typography variant='body2' className='font-semibold'>
                Dokumen Pendukung Lainnya
              </Typography>

              <Typography variant='caption' color='text.disabled'>
                (optional)
              </Typography>
            </div>

            <Typography variant='caption' color='text.secondary' className='block mbe-2'>
              Tambahkan berkas pendukung lainnya seperti surat keterangan usaha atau portofolio.
            </Typography>

            <div
              {...getAdditionalRootProps({
                className: `
                  flex items-center gap-3
                  rounded-lg border border-dashed
                  px-3 py-3 cursor-pointer
                  transition-all duration-200
                  ${
                  isAdditionalDragActive
                    ? 'border-primary bg-primary/5'
                    : 'border-divider hover:border-primary hover:bg-primary/5'
                }
                `
              })}
            >
              <input {...getAdditionalInputProps()} />

              <CustomAvatar variant='rounded' skin='light' color='secondary' size={40}>
                <i className='tabler-plus text-lg' />
              </CustomAvatar>

              <div className='min-is-0 flex-1'>
                <Typography variant='body2' className='font-medium'>
                  Tambahkan dokumen
                </Typography>

                <Typography variant='caption' color='text.secondary'>
                  Klik atau tarik satu atau beberapa file
                </Typography>
              </div>

              <Button variant='tonal' size='small' type='button'>
                Pilih File
              </Button>
            </div>

            {additionalError && (
              <Typography variant='caption' color='error' className='block mt-2'>
                {additionalError}
              </Typography>
            )}

            {additionalDocuments.length > 0 && (
              <div className='flex flex-col gap-2 mt-3'>
                {additionalDocuments.map(doc => (
                  <div key={doc.id} className='flex items-center gap-3 p-2.5 rounded-lg border'>
                    <CustomAvatar
                      variant='rounded'
                      skin='light'
                      color={doc.fileType.startsWith('image/') ? 'info' : 'error'}
                      size={36}
                    >
                      <i
                        className={
                          doc.fileType.startsWith('image/')
                            ? 'tabler-photo'
                            : 'tabler-file-type-pdf'
                        }
                      />
                    </CustomAvatar>

                    <div className='min-is-0 flex-1'>
                      <Typography variant='body2' className='font-medium truncate'>
                        {doc.fileName}
                      </Typography>

                      <Typography variant='caption' color='text.secondary'>
                        {formatFileSize(doc.fileSize)}
                      </Typography>
                    </div>

                    <Tooltip title='Lihat'>
                      <IconButton size='small' onClick={() => setPreviewDoc(doc)}>
                        <i className='tabler-eye' />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title='Hapus'>
                      <IconButton
                        size='small'
                        color='error'
                        onClick={() => handleRemoveAdditionalDoc(doc.id)}
                      >
                        <i className='tabler-trash' />
                      </IconButton>
                    </Tooltip>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* DOCUMENT PREVIEW DIALOG */}
      <Dialog
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        maxWidth='md'
        fullWidth
      >
        <DialogTitle className='flex items-center justify-between gap-3'>
          <div className='min-is-0'>
            <Typography variant='h6' className='truncate'>
              {previewDoc?.fileName}
            </Typography>

            {previewDoc && (
              <Typography variant='caption' color='text.secondary'>
                {formatFileSize(previewDoc.fileSize)}
              </Typography>
            )}
          </div>

          <IconButton size='small' onClick={() => setPreviewDoc(null)}>
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          {previewDoc && previewUrl ? (
            previewDoc.fileType.startsWith('image/') ? (
              <div className='flex justify-center'>
                <img
                  src={previewUrl}
                  alt={previewDoc.fileName}
                  className='max-bs-[70vh] max-is-full object-contain rounded'
                />
              </div>
            ) : (
              <iframe
                src={previewUrl}
                title={previewDoc.fileName}
                className='w-full bs-[70vh] rounded border'
              />
            )
          ) : (
            <div className='flex flex-col items-center justify-center bs-[300px]'>
              <CustomAvatar variant='rounded' skin='light' color='error' size={64}>
                <i className='tabler-file-type-pdf text-3xl' />
              </CustomAvatar>

              <Typography className='mt-3 font-medium'>Preview tidak tersedia</Typography>

              <Typography variant='body2' color='text.secondary'>
                File dokumen tidak dapat dimuat.
              </Typography>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

export default ParticipantDocumentsCard
