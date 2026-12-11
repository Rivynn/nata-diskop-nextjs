'use client'

// React & Next Imports
import Link from 'next/link'

// MUI Imports
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'

// Core & Type Imports
import CustomAvatar from '@core/components/mui/Avatar'
import type { ThemeColor } from '@core/types'
import type { TrainerCertificateRow } from '@/services/trainer/trainer-certificate.service'
import { getInitials } from '@/utils/getInitials'

type Props = {
  open: boolean
  onClose: () => void
  record: TrainerCertificateRow | null
}

const statusColorMap: Record<'DRAFT' | 'ISSUED' | 'REVOKED', ThemeColor> = {
  DRAFT: 'warning',
  ISSUED: 'success',
  REVOKED: 'error'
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

const formatDate = (value?: string | null) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d)
}

const CertificateDetailDrawer = ({ open, onClose, record }: Props) => {
  const isHead = record ? record.instructorRole === 'HEAD' || record.isLead : false

  return (
    <Drawer
      anchor='right'
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 600 } } }}
    >
      {/* Sticky Header */}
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
          <div className='flex items-center gap-3.5 min-w-0'>
            {record && (
              <CustomAvatar
                src={record.participantAvatar ?? undefined}
                skin='light'
                color='primary'
                size={48}
              >
                {getInitials(record.participantName)}
              </CustomAvatar>
            )}
            <div className='min-w-0'>
              <Typography variant='h5' noWrap>
                {record?.participantName || 'Detail Sertifikat'}
              </Typography>
              <Typography variant='body2' color='text.secondary' noWrap>
                {record?.participantEmail || '-'}
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                {record?.participantInstitution || record?.participantCode || '-'}
              </Typography>
            </div>
          </div>

          <IconButton onClick={onClose} aria-label='Tutup drawer'>
            <i className='tabler-x' />
          </IconButton>
        </div>

        {record && (
          <div className='flex flex-wrap items-center gap-2 mt-4'>
            <Chip
              size='small'
              variant='tonal'
              color={statusColorMap[record.status]}
              icon={
                <i
                  className={
                    record.status === 'ISSUED'
                      ? 'tabler-certificate'
                      : record.status === 'REVOKED'
                        ? 'tabler-certificate-off'
                        : 'tabler-file-pencil'
                  }
                />
              }
              label={record.statusLabel}
            />
            <Chip
              size='small'
              variant='outlined'
              icon={<i className='tabler-book' />}
              label={`${record.trainingCode}${record.trainingBatch ? ` • ${record.trainingBatch}` : ''}`}
            />
            <Chip
              size='small'
              variant='tonal'
              color={isHead ? 'primary' : 'info'}
              label={isHead ? 'Pelatih Utama' : 'Pelatih Pembantu'}
            />
          </div>
        )}
      </Box>

      {/* Body */}
      <Box sx={{ p: 5 }} className='flex flex-col gap-6'>
        {record && (
          <>
            {/* Nomor Sertifikat */}
            <Box
              className='rounded-lg border p-4 text-center'
              sx={{
                borderColor: `${statusColorMap[record.status]}.main`,
                bgcolor: 'action.hover'
              }}
            >
              <Typography variant='caption' color='text.secondary' display='block'>
                Nomor Sertifikat
              </Typography>
              <Typography variant='h5' fontWeight={700} color='primary.main' className='mt-1'>
                {record.certificateNumber}
              </Typography>
              {record.finalScore !== null && (
                <div className='flex items-center justify-center gap-2 mt-2'>
                  <Chip
                    size='small'
                    variant='tonal'
                    color={record.isPassed ? 'success' : 'warning'}
                    label={`Nilai Akhir: ${record.finalScore}${record.gradeLabel ? ` (${record.gradeLabel})` : ''}`}
                  />
                </div>
              )}
            </Box>

            {/* Metadata Penerbitan */}
            <Box className='p-4 rounded-lg bg-actionHover'>
              <Typography variant='subtitle2' className='mbe-3'>
                Informasi Penerbitan & Kelas
              </Typography>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <Box>
                  <Typography variant='caption' color='text.secondary' display='block'>
                    Program Pelatihan
                  </Typography>
                  <Typography variant='body2' fontWeight={600}>
                    {record.trainingTitle}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant='caption' color='text.secondary' display='block'>
                    Tanggal Terbit
                  </Typography>
                  <Typography variant='body2' fontWeight={600}>
                    {formatDateTime(record.issuedAt)}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant='caption' color='text.secondary' display='block'>
                    Masa Berlaku
                  </Typography>
                  <Typography variant='body2' fontWeight={600}>
                    {record.expiresAt ? formatDate(record.expiresAt) : 'Seumur Hidup / Tidak Dibatasi'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant='caption' color='text.secondary' display='block'>
                    Diterbitkan Oleh
                  </Typography>
                  <Typography variant='body2' fontWeight={600}>
                    {record.issuedByName || 'Sistem'}
                  </Typography>
                </Box>
              </div>
            </Box>

            {/* Alasan Pencabutan (jika REVOKED) */}
            {record.status === 'REVOKED' && (
              <Box
                className='p-4 rounded-lg border'
                sx={{ borderColor: 'error.main', bgcolor: 'error.lightOpacity' }}
              >
                <Typography variant='subtitle2' color='error.main' className='mbe-1'>
                  Sertifikat Dicabut ({formatDateTime(record.revokedAt)})
                </Typography>
                <Typography variant='body2' color='text.primary'>
                  {record.revokedReason || 'Tidak ada alasan pencabutan yang dicatat.'}
                </Typography>
                {record.revokedByName && (
                  <Typography variant='caption' color='text.secondary' display='block' className='mt-1'>
                    Dicabut oleh: {record.revokedByName}
                  </Typography>
                )}
              </Box>
            )}

            <Box
              className='p-3 rounded-lg border border-divider'
              sx={{ bgcolor: 'action.hover' }}
            >
              <Typography variant='caption' color='text.secondary' display='block'>
                Penerbitan dan pencabutan sertifikat dikelola oleh Admin / Pegawai. Pelatih dapat
                memantau status sertifikat serta meninjau kelas terkait.
              </Typography>
            </Box>

            {/* Aksi */}
            <div className='flex flex-wrap items-center justify-end gap-3 pt-1'>
              {record.fileUrl && (
                <Button
                  component='a'
                  href={record.fileUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  variant='tonal'
                  color='success'
                  startIcon={<i className='tabler-download' />}
                >
                  Unduh File Sertifikat
                </Button>
              )}

              <Button
                component={Link}
                href={`/trainer/trainings/${record.trainingId}`}
                variant='contained'
                startIcon={<i className='tabler-school' />}
                onClick={onClose}
              >
                Lihat Kelas Pelatihan
              </Button>
            </div>
          </>
        )}
      </Box>
    </Drawer>
  )
}

export default CertificateDetailDrawer
