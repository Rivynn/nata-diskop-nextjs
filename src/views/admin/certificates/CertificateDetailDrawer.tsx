'use client'

import { useEffect, useState } from 'react'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'

import Swal from 'sweetalert2'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import type { ThemeColor } from '@core/types'
import type {
  CertificateStatus,
  CertificateType
} from '@/types/apps/certificateTypes'
import { getInitials } from '@/utils/getInitials'

type CertificateDetailDrawerProps = {
  open: boolean
  onClose: () => void
  record: CertificateType | null
  submitting?: boolean
  statusConfig: Record<
    CertificateStatus,
    { color: ThemeColor; label: string; icon: string }
  >
  onIssue: (record: CertificateType) => Promise<CertificateType | void>
  onRevoke: (record: CertificateType) => Promise<CertificateType | void>
  onPrint: (record: CertificateType) => void
  onSaveNote: (
    record: CertificateType,
    note: string
  ) => Promise<CertificateType | void>
}

const formatDate = (value?: string) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d)
}

const formatDateTime = (value?: string) => {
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

const CertificateDetailDrawer = ({
                                   open,
                                   onClose,
                                   record,
                                   submitting = false,
                                   statusConfig,
                                   onIssue,
                                   onRevoke,
                                   onPrint,
                                   onSaveNote
                                 }: CertificateDetailDrawerProps) => {
  const [editNote, setEditNote] = useState('')

  useEffect(() => {
    setEditNote(record?.adminNotes || '')
  }, [record, open])

  return (
    <Drawer
      anchor='right'
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 640 } } }}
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
            <Typography variant='h5'>Detail Sertifikat</Typography>
            <Typography variant='body2' color='text.secondary'>
              Informasi penerbitan, cetak sertifikat, dan riwayat.
            </Typography>
          </div>
          <IconButton onClick={onClose}>
            <i className='tabler-x' />
          </IconButton>
        </div>
      </Box>

      <Box sx={{ p: 5 }}>
        {record && (
          <>
            <Box className='flex items-center gap-3 mbe-5'>
              <CustomAvatar size={48}>
                {getInitials(record.participant.fullName)}
              </CustomAvatar>
              <div>
                <Typography variant='h6'>
                  {record.participant.fullName}
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {record.participant.email}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  {record.participant.institution || '-'}
                </Typography>
              </div>
            </Box>

            <Box className='grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-lg bg-actionHover mbe-6'>
              <Box>
                <Typography variant='caption' color='text.secondary'>
                  Pelatihan
                </Typography>
                <Typography variant='body2' fontWeight='medium'>
                  {record.training.trainingName}
                </Typography>
              </Box>
              <Box>
                <Typography variant='caption' color='text.secondary'>
                  Batch
                </Typography>
                <Typography variant='body2' fontWeight='medium'>
                  {record.training.trainingBatch}
                </Typography>
              </Box>
              <Box>
                <Typography variant='caption' color='text.secondary'>
                  Periode Pelatihan
                </Typography>
                <Typography variant='body2' fontWeight='medium'>
                  {formatDate(record.training.startDate)} -{' '}
                  {formatDate(record.training.endDate)}
                </Typography>
              </Box>
              <Box>
                <Typography variant='caption' color='text.secondary'>
                  Status Sertifikat
                </Typography>
                <div className='mt-1'>
                  <Chip
                    size='small'
                    variant='tonal'
                    color={statusConfig[record.status].color}
                    icon={<i className={statusConfig[record.status].icon} />}
                    label={statusConfig[record.status].label}
                  />
                </div>
              </Box>
            </Box>

            <Typography variant='h6' className='mbe-3'>
              Informasi Penerbitan
            </Typography>
            <Box className='grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-lg border mbe-6'>
              <Box>
                <Typography variant='caption' color='text.secondary'>
                  Nomor Sertifikat
                </Typography>
                <Typography
                  variant='body2'
                  fontWeight='medium'
                  className='font-mono'
                >
                  {record.certificateNumber || (
                    <span className='text-textDisabled italic'>
                      Belum terbit
                    </span>
                  )}
                </Typography>
              </Box>
              <Box>
                <Typography variant='caption' color='text.secondary'>
                  Tanggal Terbit
                </Typography>
                <Typography variant='body2' fontWeight='medium'>
                  {formatDate(record.issuedAt ?? undefined)}
                </Typography>
              </Box>
              <Box>
                <Typography variant='caption' color='text.secondary'>
                  Diterbitkan Oleh
                </Typography>
                <Typography variant='body2' fontWeight='medium'>
                  {record.issuedBy || '-'}
                </Typography>
              </Box>
              <Box>
                <Typography variant='caption' color='text.secondary'>
                  Cetak / Generate Sertifikat
                </Typography>
                <div className='mt-1'>
                  {record.status === 'issued' ? (
                    <Button
                      size='small'
                      variant='tonal'
                      color='primary'
                      startIcon={<i className='tabler-printer' />}
                      onClick={() => onPrint(record)}
                    >
                      Cetak Sertifikat
                    </Button>
                  ) : (
                    <Typography
                      variant='body2'
                      className='text-textDisabled italic'
                    >
                      Terbitkan dulu untuk mencetak
                    </Typography>
                  )}
                </div>
              </Box>
            </Box>

            {record.verificationUrl && record.status === 'issued' && (
              <>
                <Typography variant='h6' className='mbe-3'>
                  Verifikasi Publik
                </Typography>
                <Box className='p-4 rounded-lg border border-info-main bg-info-lighterOpacity mbe-6'>
                  <div className='flex items-start gap-3'>
                    <i className='tabler-shield-check text-info-main text-2xl' />
                    <div>
                      <Typography
                        variant='body2'
                        fontWeight='medium'
                        color='info.main'
                      >
                        Sertifikat ini dapat diverifikasi secara publik
                      </Typography>
                      <Typography
                        variant='caption'
                        color='text.secondary'
                        className='block mbe-2'
                      >
                        Bagikan URL di bawah ini agar pihak ketiga dapat
                        memeriksa keaslian sertifikat.
                      </Typography>
                      <Box className='flex items-center gap-2'>
                        <Typography
                          variant='caption'
                          className='bg-backgroundPaper px-2 py-1 rounded border font-mono text-xs select-all'
                        >
                          {record.verificationUrl}
                        </Typography>
                        <IconButton
                          size='small'
                          onClick={() => {
                            navigator.clipboard.writeText(
                              record.verificationUrl!
                            )
                            Swal.fire(
                              'Tersalin!',
                              'URL verifikasi berhasil disalin.',
                              'success'
                            )
                          }}
                        >
                          <i className='tabler-copy text-sm' />
                        </IconButton>
                      </Box>
                    </div>
                  </div>
                </Box>
              </>
            )}

            <Typography variant='h6' className='mbe-3'>
              Catatan Administrator
            </Typography>
            <CustomTextField
              fullWidth
              multiline
              rows={3}
              placeholder='Tambahkan catatan penting terkait sertifikat ini...'
              value={editNote}
              disabled={submitting}
              onChange={e => setEditNote(e.target.value)}
              className='mbe-3'
            />
            <div className='flex justify-end mbe-6'>
              <Button
                size='small'
                variant='tonal'
                disabled={submitting}
                onClick={() => onSaveNote(record, editNote)}
                startIcon={<i className='tabler-device-floppy' />}
              >
                Simpan Catatan
              </Button>
            </div>

            <Divider className='mbe-6' />

            <div className='flex flex-col gap-2'>
              {record.status === 'pending' && (
                <Button
                  fullWidth
                  variant='contained'
                  color='success'
                  disabled={submitting}
                  startIcon={<i className='tabler-certificate' />}
                  onClick={() => onIssue(record)}
                >
                  Terbitkan Sertifikat Sekarang
                </Button>
              )}
              {record.status === 'issued' && (
                <>
                  <Button
                    fullWidth
                    variant='contained'
                    color='primary'
                    disabled={submitting}
                    startIcon={<i className='tabler-printer' />}
                    onClick={() => onPrint(record)}
                  >
                    Generate & Cetak Sertifikat
                  </Button>
                  <Button
                    fullWidth
                    variant='outlined'
                    color='error'
                    disabled={submitting}
                    startIcon={<i className='tabler-ban' />}
                    onClick={() => onRevoke(record)}
                  >
                    Batalkan Sertifikat
                  </Button>
                </>
              )}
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

export default CertificateDetailDrawer
