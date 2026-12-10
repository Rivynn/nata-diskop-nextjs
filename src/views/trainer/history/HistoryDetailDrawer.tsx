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
import type { TrainerTeachingHistoryRow } from '@/services/trainer-history.service'

type HistoryDetailDrawerProps = {
  open: boolean
  onClose: () => void
  record: TrainerTeachingHistoryRow | null
}

const statusMap: Record<string, { label: string; color: ThemeColor }> = {
  DRAFT: { label: 'Draft', color: 'secondary' },
  OPEN: { label: 'Dibuka', color: 'success' },
  SCHEDULED: { label: 'Terjadwal', color: 'primary' },
  ONGOING: { label: 'Berlangsung', color: 'info' },
  COMPLETED: { label: 'Selesai', color: 'success' },
  CANCELLED: { label: 'Dibatalkan', color: 'error' }
}

const methodMap: Record<string, string> = {
  OFFLINE: 'Tatap Muka',
  ONLINE: 'Daring (Online)',
  HYBRID: 'Hybrid'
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

const HistoryDetailDrawer = ({ open, onClose, record }: HistoryDetailDrawerProps) => {
  const isSession = record?.recordType === 'SESSION'
  const isHead = record ? record.instructorRole === 'HEAD' || record.isLead : false
  const rawStatus = isSession ? record?.sessionStatus : record?.trainingStatus
  const statusInfo = rawStatus
    ? statusMap[rawStatus] ?? { label: rawStatus, color: 'secondary' as ThemeColor }
    : null

  return (
    <Drawer
      anchor='right'
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 620 } } }}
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
                skin='light'
                color={isSession ? 'info' : 'primary'}
                size={48}
                variant='rounded'
              >
                <i
                  className={`${isSession ? 'tabler-presentation' : 'tabler-school'} text-2xl`}
                />
              </CustomAvatar>
            )}
            <div className='min-w-0'>
              <Typography variant='h5' noWrap>
                {isSession
                  ? `Sesi ${record?.sessionNumber ?? ''}: ${record?.sessionTitle ?? ''}`
                  : record?.trainingTitle}
              </Typography>
              <Typography variant='body2' color='text.secondary' noWrap>
                {isSession ? record?.trainingTitle : record?.categoryName || 'Program Pelatihan'}
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                {record?.trainingCode}
                {record?.batchLabel ? ` • ${record.batchLabel}` : ''}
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
              color={isSession ? 'info' : 'primary'}
              label={record.recordTypeLabel}
            />
            <Chip
              size='small'
              variant='tonal'
              color={isHead ? 'primary' : 'info'}
              icon={<i className={isHead ? 'tabler-crown' : 'tabler-user-check'} />}
              label={isHead ? 'Pelatih Utama' : 'Pelatih Pembantu'}
            />
            {statusInfo && (
              <Chip
                size='small'
                variant='tonal'
                color={statusInfo.color}
                label={statusInfo.label}
              />
            )}
            <Chip
              size='small'
              variant='outlined'
              label={methodMap[record.method] ?? record.method}
            />
          </div>
        )}
      </Box>

      {/* Body */}
      <Box sx={{ p: 5 }} className='flex flex-col gap-6'>
        {record && (
          <>
            {/* Blok Informasi Pengajaran */}
            <Box className='p-4 rounded-lg bg-actionHover'>
              <Typography variant='subtitle2' className='mbe-3'>
                Detail Pelaksanaan Pengajaran
              </Typography>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <Box>
                  <Typography variant='caption' color='text.secondary' display='block'>
                    {isSession ? 'Waktu Sesi' : 'Periode Pelatihan'}
                  </Typography>
                  <Typography variant='body2' fontWeight={600}>
                    {isSession
                      ? formatDateTime(record.sessionDate)
                      : `${formatDate(record.periodStart)} – ${formatDate(record.periodEnd)}`}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant='caption' color='text.secondary' display='block'>
                    Tanggal Penugasan Pelatih
                  </Typography>
                  <Typography variant='body2' fontWeight={600}>
                    {formatDate(record.assignedAt)}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant='caption' color='text.secondary' display='block'>
                    Peran Mengajar
                  </Typography>
                  <Typography variant='body2' fontWeight={600}>
                    {isHead ? 'Pelatih Utama (Lead)' : 'Pelatih Pembantu'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant='caption' color='text.secondary' display='block'>
                    {isSession ? 'Lokasi / Ruang' : 'Kategori'}
                  </Typography>
                  <Typography variant='body2' fontWeight={600}>
                    {isSession
                      ? record.location || 'Belum ditentukan'
                      : record.categoryName || 'Umum'}
                  </Typography>
                </Box>
              </div>
            </Box>

            {/* Blok Metrik Kelas / Sesi */}
            <Box
              className='rounded-lg border p-4'
              sx={{
                borderColor: 'primary.main',
                bgcolor: 'action.hover'
              }}
            >
              <Typography variant='caption' color='text.secondary' display='block' className='mbe-3'>
                Ringkasan Capaian & Partisipasi
              </Typography>

              <div className='grid grid-cols-3 gap-3 text-center'>
                <Box className='p-2.5 rounded bg-backgroundPaper border border-divider'>
                  <Typography variant='h5' fontWeight={700} color='primary.main'>
                    {record.participantCount}
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    Peserta
                  </Typography>
                </Box>

                <Box className='p-2.5 rounded bg-backgroundPaper border border-divider'>
                  <Typography variant='h5' fontWeight={700} color='info.main'>
                    {record.attendanceCount}
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    Kehadiran
                  </Typography>
                </Box>

                <Box className='p-2.5 rounded bg-backgroundPaper border border-divider'>
                  <Typography variant='h5' fontWeight={700} color='success.main'>
                    {isSession ? `${record.totalDurationMinutes}m` : record.certificateCount}
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    {isSession ? 'Durasi Materi' : 'Sertifikat'}
                  </Typography>
                </Box>
              </div>
            </Box>

            {/* Catatan / Materi */}
            <Box className='p-4 rounded-lg border' sx={{ borderColor: 'divider' }}>
              <Typography variant='h6' className='mbe-2'>
                {isSession ? 'Agenda / Materi Sesi' : 'Catatan Penugasan'}
              </Typography>
              <Typography variant='body2' color='text.primary'>
                {record.summaryNote}
              </Typography>
            </Box>

            {/* Aksi Cepat */}
            <div className='flex flex-wrap items-center justify-end gap-3 pt-1'>
              {isSession && (
                <Button
                  component={Link}
                  href={`/trainer/trainings/${record.trainingId}/sessions`}
                  variant='tonal'
                  color='info'
                  startIcon={<i className='tabler-calendar-check' />}
                  onClick={onClose}
                >
                  Sesi & Kehadiran
                </Button>
              )}

              <Button
                component={Link}
                href={`/trainer/trainings/${record.trainingId}`}
                variant='contained'
                startIcon={<i className='tabler-layout-dashboard' />}
                onClick={onClose}
              >
                Buka Workspace Kelas
              </Button>
            </div>
          </>
        )}
      </Box>
    </Drawer>
  )
}

export default HistoryDetailDrawer
