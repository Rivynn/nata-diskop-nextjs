'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { MouseEvent } from 'react'

// MUI Imports
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type {
  ProfileMediaCategoryKey,
  ProfileMediaItem
} from '@/services/profile-media.service'

const categoryLabels: Record<ProfileMediaCategoryKey, string> = {
  photo: 'Pas Foto',
  identity: 'Identitas',
  education: 'Pendidikan',
  certificate: 'Sertifikat',
  administration: 'Administrasi',
  other: 'Lainnya'
}

const DocumentPreview = ({ document }: { document: ProfileMediaItem }) => {
  if (document.type === 'image' && document.preview) {
    return (
      <div className='relative overflow-hidden rounded-xl border border-divider bs-[190px]'>
        <img
          src={document.preview}
          alt='Pratinjau dokumen'
          className='absolute inset-0 w-full h-full object-cover scale-110 blur-[16px]'
        />

        <div className='absolute inset-0 bg-black/20' />

        <div className='absolute inset-0 flex flex-col items-center justify-center'>
          <div className='flex items-center justify-center bs-12 is-12 rounded-full bg-white/90 shadow-lg'>
            <i className='tabler-lock text-[22px] text-textPrimary' />
          </div>

          <Typography variant='caption' className='font-semibold text-white mt-2'>
            Dokumen Terlindungi
          </Typography>

          <Typography variant='caption' className='text-white/80'>
            Klik untuk melihat
          </Typography>
        </div>
      </div>
    )
  }

  if (document.type === 'pdf') {
    return (
      <div className='relative overflow-hidden rounded-xl border border-divider bg-background bs-[190px]'>
        <div className='absolute inset-5 rounded-lg border border-divider bg-paper shadow-sm overflow-hidden'>
          <div className='absolute inset-5 flex flex-col gap-3'>
            <div className='h-3 w-32 rounded bg-error/20' />
            <div className='h-2 w-4/5 rounded bg-textSecondary/10' />
            <div className='h-2 w-full rounded bg-textSecondary/10' />
            <div className='h-2 w-11/12 rounded bg-textSecondary/10' />
            <div className='mt-2 flex flex-col gap-2'>
              <div className='h-2 w-full rounded bg-textSecondary/10' />
              <div className='h-2 w-10/12 rounded bg-textSecondary/10' />
              <div className='h-2 w-9/12 rounded bg-textSecondary/10' />
            </div>
          </div>

          <div className='absolute inset-0 backdrop-blur-[7px] bg-background/30' />
        </div>

        <div className='absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-black/45 via-black/5 to-transparent'>
          <div className='flex items-center justify-center bs-12 is-12 rounded-full bg-white/90 shadow-lg'>
            <i className='tabler-file-lock text-[22px] text-textPrimary' />
          </div>

          <Typography variant='caption' className='font-semibold text-white mt-2'>
            Dokumen Terlindungi
          </Typography>

          <Typography variant='caption' className='text-white/80'>
            Klik untuk melihat
          </Typography>
        </div>
      </div>
    )
  }

  return (
    <div className='relative overflow-hidden rounded-xl border border-divider bg-background bs-[190px]'>
      <div className='absolute inset-5 rounded-lg border border-divider bg-background overflow-hidden'>
        <div className='absolute inset-5 flex flex-col gap-3'>
          <div className='h-3 w-36 rounded bg-info/20' />
          <div className='h-2 w-full rounded bg-textSecondary/10' />
          <div className='h-2 w-11/12 rounded bg-textSecondary/10' />
          <div className='h-2 w-4/5 rounded bg-textSecondary/10' />
          <div className='mt-3 h-16 rounded bg-textSecondary/5' />
        </div>

        <div className='absolute inset-0 backdrop-blur-[7px] bg-background/30' />
      </div>

      <div className='absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-black/45 via-black/5 to-transparent'>
        <div className='flex items-center justify-center bs-12 is-12 rounded-full bg-white/90 shadow-lg'>
          <i className='tabler-file-lock text-[22px] text-textPrimary' />
        </div>

        <Typography variant='caption' className='font-semibold text-white mt-2'>
          Dokumen Terlindungi
        </Typography>

        <Typography variant='caption' className='text-white/80'>
          Klik untuk melihat
        </Typography>
      </div>
    </div>
  )
}

const DocumentCard = ({
  document,
  onView,
  onDetail,
  onDownload,
  onDelete
}: {
  document: ProfileMediaItem
  onView: () => void
  onDetail: () => void
  onDownload: () => void
  onDelete?: () => void
}) => {
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null)
  const menuOpen = Boolean(menuAnchor)

  const handleMenuOpen = (event: MouseEvent<HTMLElement>) => {
    event.stopPropagation()
    setMenuAnchor(event.currentTarget)
  }

  const handleMenuClose = () => {
    setMenuAnchor(null)
  }

  return (
    <>
      <Card
        variant='outlined'
        onClick={onView}
        sx={{
          height: '100%',
          overflow: 'hidden',
          cursor: 'pointer',
          transition: 'all 0.25s ease',
          '&:hover': {
            borderColor: 'var(--mui-palette-primary-main)',
            boxShadow: '0 10px 28px rgba(0,0,0,0.08)',
            transform: 'translateY(-3px)'
          }
        }}
      >
        <DocumentPreview document={document} />

        <CardContent className='flex flex-col gap-2.5'>
          <div className='flex items-start justify-between gap-2'>
            <div className='min-is-0'>
              <Typography className='font-medium truncate' title={document.name}>
                {document.name}
              </Typography>

              <Typography
                variant='body2'
                color='text.secondary'
                className='truncate'
                title={document.description}
              >
                {document.description}
              </Typography>
            </div>

            <IconButton
              size='small'
              className='shrink-0'
              onClick={handleMenuOpen}
              aria-label={`Menu ${document.name}`}
              aria-controls={menuOpen ? `document-menu-${document.id}` : undefined}
              aria-haspopup='true'
              aria-expanded={menuOpen ? 'true' : undefined}
            >
              <i className='tabler-dots-vertical' />
            </IconButton>
          </div>

          <div className='flex items-center justify-between gap-2'>
            <div className='flex items-center gap-2 flex-wrap'>
              <Chip size='small' variant='tonal' label={categoryLabels[document.category]} />

              {document.verified && (
                <Chip
                  size='small'
                  color='success'
                  variant='tonal'
                  label='Terverifikasi'
                  icon={<i className='tabler-circle-check text-[13px]' />}
                />
              )}
            </div>

            <Typography variant='caption' color='text.disabled'>
              {document.fileType}
            </Typography>
          </div>

          <Typography variant='caption' color='text.disabled'>
            {document.source} • {document.size} • {document.updatedAt}
          </Typography>
        </CardContent>
      </Card>

      <Menu
        id={`document-menu-${document.id}`}
        anchorEl={menuAnchor}
        open={menuOpen}
        onClose={handleMenuClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem
          onClick={() => {
            handleMenuClose()
            onView()
          }}
        >
          <ListItemIcon>
            <i className='tabler-eye text-[20px]' />
          </ListItemIcon>
          <ListItemText primary='Lihat Dokumen' />
        </MenuItem>

        <MenuItem
          onClick={() => {
            handleMenuClose()
            onDetail()
          }}
        >
          <ListItemIcon>
            <i className='tabler-info-circle text-[20px]' />
          </ListItemIcon>
          <ListItemText primary='Detail Dokumen' />
        </MenuItem>

        <MenuItem
          onClick={() => {
            handleMenuClose()
            onDownload()
          }}
        >
          <ListItemIcon>
            <i className='tabler-download text-[20px]' />
          </ListItemIcon>
          <ListItemText primary='Unduh Dokumen' />
        </MenuItem>

        {document.canDelete && onDelete && (
          <MenuItem
            onClick={() => {
              handleMenuClose()
              onDelete()
            }}
          >
            <ListItemIcon>
              <i className='tabler-trash text-[20px] text-error' />
            </ListItemIcon>
            <ListItemText primary='Hapus Dokumen' className='text-error' />
          </MenuItem>
        )}
      </Menu>
    </>
  )
}

const DocumentSection = ({
  title,
  items,
  onView,
  onDetail,
  onDownload,
  onDelete
}: {
  title: string
  items: ProfileMediaItem[]
  onView: (document: ProfileMediaItem) => void
  onDetail: (document: ProfileMediaItem) => void
  onDownload: (document: ProfileMediaItem) => void
  onDelete: (document: ProfileMediaItem) => void
}) => {
  if (!items.length) return null

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex items-center justify-between'>
        <Typography
          variant='body2'
          color='text.disabled'
          className='uppercase font-semibold'
        >
          {title}
        </Typography>

        <Typography variant='caption' color='text.disabled'>
          {items.length} dokumen
        </Typography>
      </div>

      <Grid container spacing={4}>
        {items.map(item => (
          <Grid key={item.id} size={{ xs: 12, sm: 6, lg: 4 }}>
            <DocumentCard
              document={item}
              onView={() => onView(item)}
              onDetail={() => onDetail(item)}
              onDownload={() => onDownload(item)}
              onDelete={item.canDelete ? () => onDelete(item) : undefined}
            />
          </Grid>
        ))}
      </Grid>
    </div>
  )
}

const DocumentSecurityDialog = ({
  document,
  open,
  onClose,
  onView
}: {
  document: ProfileMediaItem | null
  open: boolean
  onClose: () => void
  onView: () => void
}) => {
  if (!document) return null

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='sm'>
      <DialogTitle className='flex items-center justify-between'>
        <div className='flex flex-col'>
          <Typography variant='h6' className='font-semibold'>
            {document.name}
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            Dokumen terlindungi
          </Typography>
        </div>

        <IconButton onClick={onClose}>
          <i className='tabler-x' />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <div className='flex flex-col items-center justify-center py-10 gap-5'>
          <div className='relative'>
            <div className='absolute inset-0 rounded-full bg-primary/10 blur-xl' />
            <div className='relative flex items-center justify-center bs-20 is-20 rounded-full bg-primary/10'>
              <i className='tabler-shield-lock text-[42px] text-primary' />
            </div>
          </div>

          <div className='flex flex-col items-center text-center gap-1'>
            <Typography variant='h6' className='font-semibold'>
              Dokumen Terlindungi
            </Typography>
            <Typography variant='body2' color='text.secondary' className='max-is-[440px]'>
              Dokumen ini berisi informasi pribadi dan tidak ditampilkan secara langsung untuk
              menjaga keamanan data Anda.
            </Typography>
          </div>

          <div className='flex items-center justify-center gap-2 flex-wrap'>
            <Chip size='small' variant='tonal' label={categoryLabels[document.category]} />
            <Chip size='small' variant='tonal' label={document.fileType} />
            <Chip size='small' variant='tonal' label={document.size} />
            {document.verified && (
              <Chip
                size='small'
                color='success'
                variant='tonal'
                label='Terverifikasi'
                icon={<i className='tabler-circle-check text-[13px]' />}
              />
            )}
          </div>
        </div>
      </DialogContent>

      <DialogActions>
        <Button variant='tonal' onClick={onClose}>
          Batal
        </Button>
        <Button variant='contained' startIcon={<i className='tabler-eye' />} onClick={onView}>
          Lihat Dokumen
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const DocumentViewer = ({
  document,
  open,
  onClose,
  onDownload
}: {
  document: ProfileMediaItem | null
  open: boolean
  onClose: () => void
  onDownload: () => void
}) => {
  if (!document) return null

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='md'>
      <DialogTitle className='flex items-center justify-between gap-4'>
        <div className='flex items-center gap-3 min-is-0'>
          <div className='flex items-center justify-center bs-10 is-10 rounded bg-primary/10 shrink-0'>
            <i className='tabler-file text-[20px] text-primary' />
          </div>

          <div className='min-is-0'>
            <Typography variant='h6' className='font-semibold truncate' title={document.name}>
              {document.name}
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              {document.fileType} • {document.size} • {document.source}
            </Typography>
          </div>
        </div>

        <IconButton onClick={onClose}>
          <i className='tabler-x' />
        </IconButton>
      </DialogTitle>

      <DialogContent
        dividers
        sx={{
          minHeight: 580,
          backgroundColor: 'var(--mui-palette-background-default)'
        }}
      >
        {document.type === 'image' && document.fileUrl ? (
          <div className='flex items-center justify-center min-h-[540px] w-full p-4'>
            <img
              src={document.fileUrl}
              alt={document.name}
              className='max-bs-[540px] max-is-full object-contain rounded-xl border border-divider shadow-lg'
            />
          </div>
        ) : document.type === 'pdf' && document.fileUrl ? (
          <iframe
            src={document.fileUrl}
            title={document.name}
            className='is-full bs-[540px] rounded-xl border border-divider bg-white'
          />
        ) : (
          <div className='flex items-center justify-center min-h-[540px]'>
            <div className='flex flex-col items-center gap-4 text-center'>
              <div className='flex items-center justify-center bs-24 is-24 rounded-2xl bg-info/10'>
                <i className='tabler-file-description text-[54px] text-info' />
              </div>

              <Typography variant='h6' className='font-semibold'>
                {document.name}
              </Typography>

              <Typography variant='body2' color='text.secondary'>
                Pratinjau langsung tidak tersedia untuk format {document.fileType}. Gunakan tombol
                Unduh di bawah untuk membuka dokumen.
              </Typography>
            </div>
          </div>
        )}
      </DialogContent>

      <DialogActions>
        <Button variant='tonal' onClick={onClose}>
          Tutup
        </Button>
        <Button
          variant='contained'
          startIcon={<i className='tabler-download' />}
          onClick={onDownload}
        >
          Unduh
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const DocumentDetailDialog = ({
  document,
  open,
  onClose
}: {
  document: ProfileMediaItem | null
  open: boolean
  onClose: () => void
}) => {
  if (!document) return null

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='sm'>
      <DialogTitle className='flex items-center justify-between'>
        <Typography variant='h6' className='font-semibold'>
          Detail Dokumen
        </Typography>

        <IconButton onClick={onClose}>
          <i className='tabler-x' />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <div className='flex flex-col gap-5 py-2'>
          <div className='flex items-center gap-4'>
            <div className='flex items-center justify-center bs-14 is-14 rounded-xl bg-primary/10 shrink-0'>
              <i className='tabler-file-description text-[28px] text-primary' />
            </div>

            <div className='min-is-0'>
              <Typography className='font-semibold'>{document.name}</Typography>
              <Typography variant='body2' color='text.secondary'>
                {document.description}
              </Typography>
            </div>
          </div>

          <Divider />

          <div className='grid grid-cols-2 gap-y-5 gap-x-6'>
            <div>
              <Typography variant='caption' color='text.disabled'>
                Kategori
              </Typography>
              <Typography className='font-medium'>{categoryLabels[document.category]}</Typography>
            </div>

            <div>
              <Typography variant='caption' color='text.disabled'>
                Sumber
              </Typography>
              <Typography className='font-medium'>{document.source}</Typography>
            </div>

            <div>
              <Typography variant='caption' color='text.disabled'>
                Format
              </Typography>
              <Typography className='font-medium'>{document.fileType}</Typography>
            </div>

            <div>
              <Typography variant='caption' color='text.disabled'>
                Ukuran
              </Typography>
              <Typography className='font-medium'>{document.size}</Typography>
            </div>

            <div>
              <Typography variant='caption' color='text.disabled'>
                Diperbarui
              </Typography>
              <Typography className='font-medium'>{document.updatedAt}</Typography>
            </div>

            <div>
              <Typography variant='caption' color='text.disabled'>
                Status
              </Typography>
              <div>
                {document.verified ? (
                  <Chip
                    size='small'
                    color='success'
                    variant='tonal'
                    label='Terverifikasi'
                    icon={<i className='tabler-circle-check text-[13px]' />}
                  />
                ) : (
                  <Chip size='small' variant='tonal' label='Tersimpan' />
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>

      <DialogActions>
        <Button variant='tonal' onClick={onClose}>
          Tutup
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const ProfileMedia = () => {
  const [documents, setDocuments] = useState<ProfileMediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionMsg, setActionMsg] = useState<{ severity: 'success' | 'error'; text: string } | null>(
    null
  )

  const [selectedDocument, setSelectedDocument] = useState<ProfileMediaItem | null>(null)
  const [isSecurityDialogOpen, setIsSecurityDialogOpen] = useState(false)
  const [isViewerOpen, setIsViewerOpen] = useState(false)
  const [isDetailOpen, setIsDetailOpen] = useState(false)

  // Dialog Unggah Dokumen
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadDesc, setUploadDesc] = useState('')
  const [uploadCategory, setUploadCategory] = useState<ProfileMediaCategoryKey>('other')
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)

  const loadMedia = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/account/media', {
        cache: 'no-store',
        credentials: 'include'
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat media dan dokumen.')
      }
      setDocuments(Array.isArray(json.data) ? (json.data as ProfileMediaItem[]) : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dokumen profil.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadMedia()
  }, [loadMedia])

  const handleViewDocument = (doc: ProfileMediaItem) => {
    setSelectedDocument(doc)
    setIsSecurityDialogOpen(true)
  }

  const handleOpenViewer = () => {
    setIsSecurityDialogOpen(false)
    setIsViewerOpen(true)
  }

  const handleDetailDocument = (doc: ProfileMediaItem) => {
    setSelectedDocument(doc)
    setIsDetailOpen(true)
  }

  const handleDownloadDocument = (doc: ProfileMediaItem) => {
    if (!doc.fileUrl) return
    const a = window.document.createElement('a')
    a.href = doc.fileUrl
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.download = doc.name || 'dokumen'
    a.click()
  }

  const handleDeleteDocument = async (doc: ProfileMediaItem) => {
    if (!doc.canDelete) return
    setActionMsg(null)
    try {
      const res = await fetch(`/api/account/media/${encodeURIComponent(doc.id)}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menghapus dokumen.')
      }
      setDocuments(prev => prev.filter(item => item.id !== doc.id))
      setActionMsg({ severity: 'success', text: json.message || 'Dokumen berhasil dihapus.' })
    } catch (err) {
      setActionMsg({
        severity: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghapus dokumen.'
      })
    }
  }

  const handleSubmitUpload = async () => {
    if (!uploadTitle.trim() || !uploadFile) return
    setUploading(true)
    setActionMsg(null)

    try {
      const fd = new FormData()
      fd.append('title', uploadTitle.trim())
      fd.append('description', uploadDesc.trim())
      fd.append('category', uploadCategory)
      fd.append('file', uploadFile)

      const res = await fetch('/api/account/media', {
        method: 'POST',
        credentials: 'include',
        body: fd
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal mengunggah dokumen.')
      }

      setDocuments(prev => [json.data as ProfileMediaItem, ...prev])
      setUploadOpen(false)
      setUploadTitle('')
      setUploadDesc('')
      setUploadCategory('other')
      setUploadFile(null)
      setActionMsg({ severity: 'success', text: 'Dokumen berhasil diunggah ke database.' })
    } catch (err) {
      setActionMsg({
        severity: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengunggah dokumen.'
      })
    } finally {
      setUploading(false)
    }
  }

  const grouped = useMemo(
    () => ({
      photo: documents.filter(item => item.category === 'photo'),
      identity: documents.filter(item => item.category === 'identity'),
      education: documents.filter(item => item.category === 'education'),
      certificate: documents.filter(item => item.category === 'certificate'),
      administration: documents.filter(item => item.category === 'administration'),
      other: documents.filter(item => item.category === 'other')
    }),
    [documents]
  )

  return (
    <>
      <Card>
        <CardHeader
          avatar={
            <div className='flex items-center justify-center bs-10 is-10 rounded bg-primary text-primary-contrastText'>
              <i className='tabler-shield-lock text-[20px]' />
            </div>
          }
          title='Media & Dokumen'
          subheader='Dokumen akun, profil, pendaftaran, dan sertifikat Anda tersimpan di database'
          titleTypographyProps={{ variant: 'h5', className: 'font-semibold' }}
          action={
            <Button
              variant='contained'
              size='small'
              startIcon={<i className='tabler-upload' />}
              onClick={() => setUploadOpen(true)}
            >
              Unggah Dokumen
            </Button>
          }
        />

        <Divider />

        <CardContent>
          <div className='flex flex-col gap-7'>
            <div className='relative overflow-hidden flex items-center gap-4 p-4 rounded-xl bg-primary/5 border border-primary/10'>
              <div className='absolute -end-10 -top-10 bs-28 is-28 rounded-full bg-primary/5' />
              <div className='relative flex items-center justify-center bs-11 is-11 rounded-full bg-primary/10 shrink-0'>
                <i className='tabler-shield-lock text-[22px] text-primary' />
              </div>
              <div className='relative flex flex-col gap-0.5'>
                <Typography className='font-medium'>Dokumen Anda terlindungi</Typography>
                <Typography variant='body2' color='text.secondary'>
                  Pratinjau dokumen disamarkan untuk menjaga keamanan informasi pribadi.
                </Typography>
              </div>
            </div>

            {actionMsg && (
              <Alert severity={actionMsg.severity} onClose={() => setActionMsg(null)}>
                {actionMsg.text}
              </Alert>
            )}

            {error && <Alert severity='error'>{error}</Alert>}

            {loading ? (
              <Grid container spacing={4}>
                {[1, 2, 3].map(i => (
                  <Grid key={i} size={{ xs: 12, sm: 6, lg: 4 }}>
                    <Skeleton variant='rounded' height={280} />
                  </Grid>
                ))}
              </Grid>
            ) : documents.length === 0 ? (
              <Alert severity='info' variant='outlined'>
                Belum ada media atau dokumen tersimpan pada akun Anda. Klik{' '}
                <strong>Unggah Dokumen</strong> untuk menambahkan berkas.
              </Alert>
            ) : (
              <>
                <DocumentSection
                  title='Pas Foto'
                  items={grouped.photo}
                  onView={handleViewDocument}
                  onDetail={handleDetailDocument}
                  onDownload={handleDownloadDocument}
                  onDelete={handleDeleteDocument}
                />

                {grouped.identity.length > 0 && grouped.photo.length > 0 && <Divider />}

                <DocumentSection
                  title='Identitas'
                  items={grouped.identity}
                  onView={handleViewDocument}
                  onDetail={handleDetailDocument}
                  onDownload={handleDownloadDocument}
                  onDelete={handleDeleteDocument}
                />

                {grouped.education.length > 0 && <Divider />}

                <DocumentSection
                  title='Pendidikan'
                  items={grouped.education}
                  onView={handleViewDocument}
                  onDetail={handleDetailDocument}
                  onDownload={handleDownloadDocument}
                  onDelete={handleDeleteDocument}
                />

                {grouped.certificate.length > 0 && <Divider />}

                <DocumentSection
                  title='Sertifikat'
                  items={grouped.certificate}
                  onView={handleViewDocument}
                  onDetail={handleDetailDocument}
                  onDownload={handleDownloadDocument}
                  onDelete={handleDeleteDocument}
                />

                {grouped.administration.length > 0 && <Divider />}

                <DocumentSection
                  title='Administrasi'
                  items={grouped.administration}
                  onView={handleViewDocument}
                  onDetail={handleDetailDocument}
                  onDownload={handleDownloadDocument}
                  onDelete={handleDeleteDocument}
                />

                {grouped.other.length > 0 && <Divider />}

                <DocumentSection
                  title='Lainnya'
                  items={grouped.other}
                  onView={handleViewDocument}
                  onDetail={handleDetailDocument}
                  onDownload={handleDownloadDocument}
                  onDelete={handleDeleteDocument}
                />
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Dialog Unggah Dokumen */}
      <Dialog
        open={uploadOpen}
        onClose={() => !uploading && setUploadOpen(false)}
        fullWidth
        maxWidth='sm'
      >
        <DialogTitle>Unggah Media / Dokumen Profil</DialogTitle>
        <DialogContent dividers className='flex flex-col gap-4'>
          <CustomTextField
            fullWidth
            required
            label='Nama Dokumen'
            placeholder='Contoh: Ijazah S1, Sertifikat Pelatihan, Surat Tugas'
            value={uploadTitle}
            onChange={e => setUploadTitle(e.target.value)}
          />

          <CustomTextField
            select
            fullWidth
            label='Kategori'
            value={uploadCategory}
            onChange={e => setUploadCategory(e.target.value as ProfileMediaCategoryKey)}
          >
            {(Object.keys(categoryLabels) as ProfileMediaCategoryKey[]).map(key => (
              <MenuItem key={key} value={key}>
                {categoryLabels[key]}
              </MenuItem>
            ))}
          </CustomTextField>

          <CustomTextField
            fullWidth
            label='Keterangan (Opsional)'
            placeholder='Deskripsi singkat dokumen...'
            value={uploadDesc}
            onChange={e => setUploadDesc(e.target.value)}
          />

          <Button
            component='label'
            variant='tonal'
            color='primary'
            startIcon={<i className='tabler-file-upload' />}
          >
            {uploadFile ? uploadFile.name : 'Pilih File (JPG, PNG, PDF, DOCX maks. 10 MB)'}
            <input
              hidden
              type='file'
              accept='.jpg,.jpeg,.png,.webp,.pdf,.doc,.docx'
              onChange={e => setUploadFile(e.target.files?.[0] ?? null)}
            />
          </Button>
        </DialogContent>
        <DialogActions>
          <Button variant='tonal' color='secondary' disabled={uploading} onClick={() => setUploadOpen(false)}>
            Batal
          </Button>
          <Button
            variant='contained'
            disabled={uploading || !uploadTitle.trim() || !uploadFile}
            onClick={() => void handleSubmitUpload()}
          >
            {uploading ? 'Mengunggah...' : 'Simpan Dokumen'}
          </Button>
        </DialogActions>
      </Dialog>

      <DocumentSecurityDialog
        document={selectedDocument}
        open={isSecurityDialogOpen}
        onClose={() => setIsSecurityDialogOpen(false)}
        onView={handleOpenViewer}
      />

      <DocumentViewer
        document={selectedDocument}
        open={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
        onDownload={() => {
          if (selectedDocument) handleDownloadDocument(selectedDocument)
        }}
      />

      <DocumentDetailDialog
        document={selectedDocument}
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
      />
    </>
  )
}

export default ProfileMedia
