'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'

// Type Imports
import type { ThemeColor } from '@core/types'
import type { VendorStatus, VendorType } from '@/types/apps/vendorTypes'

// Component Imports
import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'

// Util Imports
import { getCompanyInitials } from '@/utils/companyInitials'

interface VendorDetailDrawerProps {
  open: boolean
  record: VendorType | null
  submitting?: boolean
  onClose: () => void
  onEdit: (record: VendorType) => void
  onUpdateStatus: (record: VendorType, nextStatus: VendorStatus) => Promise<void>
  onSaveNote: (record: VendorType, note: string) => Promise<void>
  onSoftDelete: (record: VendorType) => Promise<void>
}

const statusConfig: Record<VendorStatus, { color: ThemeColor; label: string; icon: string }> = {
  ACTIVE: { color: 'success', label: 'Aktif', icon: 'tabler-circle-check' },
  PENDING: { color: 'warning', label: 'Dalam Proses', icon: 'tabler-clock' },
  INACTIVE: { color: 'error', label: 'Tidak Aktif', icon: 'tabler-ban' },
  REJECTED: { color: 'error', label: 'Ditolak', icon: 'tabler-circle-x' }
}

const getStatusConfig = (status?: string | null) => {
  const upper = String(status ?? 'PENDING').trim().toUpperCase() as VendorStatus

  return statusConfig[upper] ?? statusConfig.PENDING
}

const formatDate = (value?: string | null) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(d)
}

const formatDateTime = (value?: string | null) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(d)
}

const VendorDetailDrawer = ({
                              open,
                              record,
                              submitting = false,
                              onClose,
                              onEdit,
                              onUpdateStatus,
                              onSaveNote,
                              onSoftDelete
                            }: VendorDetailDrawerProps) => {
  const [editNote, setEditNote] = useState('')

  useEffect(() => {
    setEditNote(record?.adminNotes || '')
  }, [record])

  const cfg = record ? getStatusConfig(record.status) : null
  const statusUpper = record ? String(record.status ?? 'PENDING').toUpperCase() : 'PENDING'

  return (
    <Drawer
      anchor='right'
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 580 } } }}
    >
      <Box
        sx={{
          p: 5,
          borderBottom: 1,
          borderColor: 'divider',
          position: 'sticky',
          top: 0,
          bgcolor: 'background.paper',
          zIndex: 9
        }}
      >
        <div className='flex items-start justify-between gap-3'>
          <div>
            <Typography variant='h5'>Detail Perusahaan Mitra</Typography>
            <Typography variant='body2' color='text.secondary'>
              Informasi pendaftaran, penanggung jawab, dan status proses.
            </Typography>
          </div>
          <IconButton onClick={onClose}>
            <i className='tabler-x' />
          </IconButton>
        </div>
      </Box>

      <Box sx={{ p: 5 }}>
        {record && cfg && (
          <>
            <Box className='flex items-center justify-between gap-3 mbe-5'>
              <div className='flex items-center gap-3'>
                {record.logoUrl ? (
                  <CustomAvatar size={48} src={record.logoUrl} alt={record.companyName} />
                ) : (
                  <CustomAvatar size={48} skin='light' color='primary'>
                    {getCompanyInitials(record.companyName)}
                  </CustomAvatar>
                )}
                <div>
                  <Typography variant='h6'>{record.companyName}</Typography>
                  <Typography variant='body2' color='text.secondary'>
                    {record.vendorCode} • {record.industrySector} • {record.city}
                  </Typography>
                </div>
              </div>
              <Chip
                size='small'
                variant='tonal'
                color={cfg.color}
                icon={<i className={cfg.icon} />}
                label={cfg.label}
              />
            </Box>

            <Box className='grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-lg bg-actionHover mbe-6'>
              <Box>
                <Typography variant='caption' color='text.secondary'>
                  Penanggung Jawab
                </Typography>
                <Typography variant='body2' fontWeight='medium'>
                  {record.contactPerson}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  {record.contactRole || 'Kontak Utama'}
                </Typography>
              </Box>
              <Box>
                <Typography variant='caption' color='text.secondary'>
                  Kontak Dihubungi
                </Typography>
                <Typography variant='body2' fontWeight='medium'>
                  {record.contactPhone}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  {record.contactEmail}
                </Typography>
              </Box>
              <Box>
                <Typography variant='caption' color='text.secondary'>
                  Nomor MoU / PKS
                </Typography>
                <Typography variant='body2' fontWeight='medium' className='font-mono'>
                  {record.mouNumber || '-'}
                </Typography>
              </Box>
              <Box>
                <Typography variant='caption' color='text.secondary'>
                  Periode Berlaku
                </Typography>
                <Typography variant='body2' fontWeight='medium'>
                  {record.mouStartDate || record.mouEndDate
                    ? `${formatDate(record.mouStartDate)} - ${formatDate(record.mouEndDate)}`
                    : '-'}
                </Typography>
              </Box>
              <Box className='sm:col-span-2'>
                <Typography variant='caption' color='text.secondary'>
                  Dokumen Bukti MoU
                </Typography>
                {record.mouFileName ? (
                  <div className='flex items-center justify-between gap-2 mt-1 p-2.5 rounded border bg-backgroundPaper'>
                    <div className='flex items-center gap-2 min-w-0'>
                      <i className='tabler-file-check text-success shrink-0' />
                      <Typography variant='body2' className='truncate'>
                        {record.mouFileName}
                      </Typography>
                    </div>
                    {record.mouFileUrl && (
                      <Button
                        size='small'
                        variant='tonal'
                        color='primary'
                        startIcon={<i className='tabler-external-link' />}
                        component='a'
                        href={record.mouFileUrl}
                        target='_blank'
                        rel='noopener noreferrer'
                      >
                        Lihat File
                      </Button>
                    )}
                  </div>
                ) : (
                  <Typography variant='body2' className='text-textDisabled italic mt-0.5'>
                    Belum ada dokumen MoU diunggah (opsional)
                  </Typography>
                )}
              </Box>
              {record.address && (
                <Box className='sm:col-span-2'>
                  <Typography variant='caption' color='text.secondary'>
                    Alamat Perusahaan
                  </Typography>
                  <Typography variant='body2'>{record.address}</Typography>
                </Box>
              )}
            </Box>

            <Typography variant='h6' className='mbe-3'>
              Catatan Administrator
            </Typography>
            <CustomTextField
              fullWidth
              multiline
              rows={3}
              placeholder='Tambahkan catatan proses pendaftaran atau komunikasi dengan pihak perusahaan...'
              value={editNote}
              onChange={e => setEditNote(e.target.value)}
              className='mbe-3'
            />
            <div className='flex justify-between items-center mbe-6'>
              <Button
                size='small'
                variant='outlined'
                disabled={submitting}
                startIcon={<i className='tabler-edit' />}
                onClick={() => {
                  onClose()
                  onEdit(record)
                }}
              >
                Edit Profil
              </Button>
              <Button
                size='small'
                variant='tonal'
                disabled={submitting}
                startIcon={<i className='tabler-device-floppy' />}
                onClick={() => onSaveNote(record, editNote)}
              >
                Simpan Catatan
              </Button>
            </div>

            <Divider className='mbe-6' />

            <div className='flex flex-col gap-2'>
              {statusUpper !== 'ACTIVE' && (
                <Button
                  fullWidth
                  variant='contained'
                  color='success'
                  disabled={submitting}
                  startIcon={<i className='tabler-circle-check' />}
                  onClick={() => onUpdateStatus(record, 'ACTIVE')}
                >
                  Aktifkan Kerja Sama
                </Button>
              )}
              {statusUpper === 'ACTIVE' && (
                <Button
                  fullWidth
                  variant='outlined'
                  color='warning'
                  disabled={submitting}
                  startIcon={<i className='tabler-ban' />}
                  onClick={() => onUpdateStatus(record, 'INACTIVE')}
                >
                  Nonaktifkan Kerja Sama
                </Button>
              )}
              <Button
                fullWidth
                variant='outlined'
                color='error'
                disabled={submitting}
                startIcon={<i className='tabler-trash' />}
                onClick={() => onSoftDelete(record)}
              >
                Hapus Perusahaan (Soft Delete)
              </Button>
            </div>

            <div className='flex items-center gap-2 mt-6 text-sm text-textSecondary'>
              <i className='tabler-clock' />
              <Typography variant='caption'>
                Terakhir diubah: {formatDateTime(record.updatedAt)}
              </Typography>
            </div>
          </>
        )}
      </Box>
    </Drawer>
  )
}

export default VendorDetailDrawer
