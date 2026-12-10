'use client'

import { useRef, ChangeEvent } from 'react'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Chip from '@mui/material/Chip'

import CustomTextField from '@core/components/mui/TextField'

export type EmployeeDocType =
  | 'KTP'
  | 'SK_PENGANGKATAN'
  | 'KONTRAK_KERJA'
  | 'IJAZAH'
  | 'SERTIFIKAT'
  | 'ADDITIONAL'

export type EmployeeDocumentItem = {
  id?: string
  documentType: EmployeeDocType
  title: string
  description?: string
  file?: File | null
  fileUrl?: string
  fileName?: string
  fileSize?: number
  mimeType?: string
  status?: 'NEW' | 'VERIFIED' | 'REJECTED'
}

type Props = {
  mode: 'create' | 'edit'
  employeeId?: string
  form: any
}

const DOC_TYPE_OPTIONS: { value: EmployeeDocType; label: string }[] = [
  { value: 'KTP', label: 'KTP' },
  { value: 'SK_PENGANGKATAN', label: 'SK Pengangkatan' },
  { value: 'KONTRAK_KERJA', label: 'Kontrak Kerja' },
  { value: 'IJAZAH', label: 'Ijazah' },
  { value: 'SERTIFIKAT', label: 'Sertifikat' },
  { value: 'ADDITIONAL', label: 'Dokumen Tambahan' }
]

const MAX_DOC_SIZE = 5 * 1024 * 1024
const ALLOWED_DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png']

const EmployeeDocuments = ({ mode, form }: Props) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pendingIndexRef = useRef<number | null>(null)

  const { values, updateField } = form
  const documents: EmployeeDocumentItem[] = Array.isArray(values.documents)
    ? values.documents
    : []

  const setDocuments = (next: EmployeeDocumentItem[]) => {
    updateField('documents', next)
  }

  const handleAddDocument = () => {
    setDocuments([
      ...documents,
      {
        documentType: 'KTP',
        title: '',
        description: '',
        file: null,
        status: 'NEW'
      }
    ])
  }

  const handleRemoveDocument = (index: number) => {
    const target = documents[index]
    if (target?.id && Array.isArray(values.removedDocumentIds)) {
      updateField('removedDocumentIds', [...values.removedDocumentIds, target.id])
    } else if (target?.id) {
      updateField('removedDocumentIds', [target.id])
    }

    setDocuments(documents.filter((_, idx) => idx !== index))
  }

  const handleFieldChange = (
    index: number,
    field: keyof EmployeeDocumentItem,
    val: string
  ) => {
    const next = documents.map((doc, idx) =>
      idx === index ? { ...doc, [field]: val } : doc
    )
    setDocuments(next)
  }

  const triggerPickFile = (index: number) => {
    pendingIndexRef.current = index
    fileInputRef.current?.click()
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    const index = pendingIndexRef.current
    event.target.value = ''

    if (!file || index === null) return

    if (!ALLOWED_DOC_TYPES.includes(file.type)) {
      alert('Format dokumen harus PDF, JPG, atau PNG.')
      return
    }

    if (file.size > MAX_DOC_SIZE) {
      alert('Ukuran dokumen maksimal 5 MB.')
      return
    }

    const next = documents.map((doc, idx) =>
      idx === index
        ? {
          ...doc,
          file,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type,
          title: doc.title?.trim() ? doc.title : file.name.replace(/\.[^.]+$/, '')
        }
        : doc
    )

    setDocuments(next)
    pendingIndexRef.current = null
  }

  return (
    <Card>
      <CardHeader
        title='Dokumen Pegawai'
        subheader={
          mode === 'edit'
            ? 'Kelola atau unggah dokumen pendukung pegawai (PDF, JPG, PNG · maks. 5 MB).'
            : 'Unggah dokumen pendukung pegawai seperti KTP, SK Pengangkatan, Kontrak Kerja, Ijazah, atau Sertifikat.'
        }
        action={
          <Button
            variant='tonal'
            size='small'
            startIcon={<i className='tabler-plus' />}
            onClick={handleAddDocument}
          >
            Tambah Dokumen
          </Button>
        }
      />

      <CardContent className='flex flex-col gap-4'>
        <input
          ref={fileInputRef}
          hidden
          type='file'
          accept='application/pdf,image/jpeg,image/png'
          onChange={handleFileChange}
        />

        {documents.length === 0 ? (
          <div className='border border-dashed rounded p-6 text-center'>
            <Typography variant='body2' color='text.secondary' className='mbe-3'>
              Belum ada dokumen pegawai ditambahkan.
            </Typography>
            <Button
              variant='outlined'
              size='small'
              startIcon={<i className='tabler-upload' />}
              onClick={handleAddDocument}
            >
              Tambah Dokumen Pertama
            </Button>
          </div>
        ) : (
          documents.map((doc, index) => (
            <div
              key={doc.id || `doc-${index}`}
              className='border rounded p-4 flex flex-col gap-4'
            >
              <div className='flex items-center justify-between gap-2'>
                <div className='flex items-center gap-2'>
                  <Typography variant='subtitle2'>
                    Dokumen #{index + 1}
                  </Typography>
                  {doc.status && (
                    <Chip
                      size='small'
                      variant='tonal'
                      color={
                        doc.status === 'VERIFIED'
                          ? 'success'
                          : doc.status === 'REJECTED'
                            ? 'error'
                            : 'info'
                      }
                      label={doc.status}
                    />
                  )}
                </div>

                <IconButton
                  size='small'
                  color='error'
                  onClick={() => handleRemoveDocument(index)}
                  aria-label='Hapus dokumen'
                >
                  <i className='tabler-trash' />
                </IconButton>
              </div>

              <Grid container spacing={4}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    select
                    fullWidth
                    label='Jenis Dokumen'
                    value={doc.documentType}
                    onChange={e =>
                      handleFieldChange(index, 'documentType', e.target.value)
                    }
                  >
                    {DOC_TYPE_OPTIONS.map(opt => (
                      <MenuItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </MenuItem>
                    ))}
                  </CustomTextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    label='Judul Dokumen'
                    placeholder='Contoh: SK Pengangkatan Pegawai'
                    value={doc.title}
                    onChange={e =>
                      handleFieldChange(index, 'title', e.target.value)
                    }
                  />
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <CustomTextField
                    fullWidth
                    label='Keterangan (Opsional)'
                    placeholder='Catatan singkat terkait dokumen'
                    value={doc.description || ''}
                    onChange={e =>
                      handleFieldChange(index, 'description', e.target.value)
                    }
                  />
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <div className='flex flex-wrap items-center justify-between gap-3'>
                    <div className='flex items-center gap-2 min-w-0'>
                      <i className='tabler-file text-textSecondary shrink-0' />
                      <Typography variant='body2' className='truncate'>
                        {doc.file?.name ||
                          doc.fileName ||
                          'Belum ada file dipilih'}
                      </Typography>
                      {doc.fileUrl && !doc.file && (
                        <Button
                          size='small'
                          variant='text'
                          href={doc.fileUrl}
                          target='_blank'
                          rel='noopener noreferrer'
                        >
                          Lihat File
                        </Button>
                      )}
                    </div>

                    <Button
                      size='small'
                      variant='tonal'
                      startIcon={<i className='tabler-upload' />}
                      onClick={() => triggerPickFile(index)}
                    >
                      {doc.fileName || doc.fileUrl ? 'Ganti File' : 'Pilih File'}
                    </Button>
                  </div>
                </Grid>
              </Grid>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}

export default EmployeeDocuments
