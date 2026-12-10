'use client'

// React & Next Imports
import Link from 'next/link'

// MUI Imports
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Rating from '@mui/material/Rating'
import Typography from '@mui/material/Typography'

// Core & Type Imports
import CustomAvatar from '@core/components/mui/Avatar'
import type { ThemeColor } from '@core/types'
import type { TrainerEvaluationRow } from '@/services/trainer/trainer-evaluation.service'
import { getInitials } from '@/utils/getInitials'

type Props = {
  open: boolean
  onClose: () => void
  record: TrainerEvaluationRow | null
}

const sourceColorMap: Record<'PARTICIPANT' | 'STAFF' | 'VENDOR', ThemeColor> = {
  PARTICIPANT: 'primary',
  STAFF: 'info',
  VENDOR: 'secondary'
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

const EvaluationDetailDrawer = ({ open, onClose, record }: Props) => {
  return (
    <Drawer
      anchor='right'
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 580 } } }}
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
                src={record.reviewerAvatar ?? undefined}
                skin='light'
                color={sourceColorMap[record.evaluatorSource] ?? 'primary'}
                size={48}
              >
                {getInitials(record.reviewerName)}
              </CustomAvatar>
            )}
            <div className='min-w-0'>
              <Typography variant='h5' noWrap>
                {record?.reviewerName || 'Detail Evaluasi'}
              </Typography>
              <Typography variant='body2' color='text.secondary' noWrap>
                {record?.reviewerEmail || 'Penilai Evaluasi Instruktur'}
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                {formatDateTime(record?.createdAt)}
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
              color={sourceColorMap[record.evaluatorSource] ?? 'primary'}
              label={record.evaluatorSourceLabel}
            />
            <Chip
              size='small'
              variant='tonal'
              color={record.isVisible ? 'success' : 'warning'}
              label={record.statusLabel}
            />
            {record.trainingCode && (
              <Chip
                size='small'
                variant='outlined'
                icon={<i className='tabler-book' />}
                label={`${record.trainingCode}${record.trainingBatch ? ` • ${record.trainingBatch}` : ''}`}
              />
            )}
          </div>
        )}
      </Box>

      {/* Body */}
      <Box sx={{ p: 5 }} className='flex flex-col gap-6'>
        {record && (
          <>
            <Box
              className='rounded-lg border p-4 text-center'
              sx={{
                borderColor: record.rating >= 4 ? 'success.main' : 'warning.main',
                bgcolor: 'action.hover'
              }}
            >
              <Typography variant='caption' color='text.secondary' display='block'>
                Skor Penilaian
              </Typography>
              <div className='flex items-center justify-center gap-2 mt-1'>
                <Typography variant='h3' color='primary.main'>
                  {record.rating.toFixed(1)}
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  / 5.0
                </Typography>
              </div>
              <div className='flex justify-center mt-1'>
                <Rating
                  readOnly
                  value={record.rating}
                  emptyIcon={<i className='tabler-star-filled' />}
                />
              </div>
            </Box>

            <Box className='p-4 rounded-lg bg-actionHover'>
              <Typography variant='subtitle2' className='mbe-2'>
                Konteks Kelas Pelatihan
              </Typography>
              <Typography variant='body2' fontWeight={600} color='text.primary'>
                {record.trainingTitle || 'Evaluasi Umum Instruktur'}
              </Typography>
              {record.trainingCode && (
                <Typography variant='caption' color='text.secondary'>
                  Kode: {record.trainingCode}
                  {record.trainingBatch ? ` • ${record.trainingBatch}` : ''}
                </Typography>
              )}
            </Box>

            <Box className='p-4 rounded-lg border' sx={{ borderColor: 'divider' }}>
              <Typography variant='h6' className='mbe-2'>
                {record.title || 'Ulasan & Masukan'}
              </Typography>
              <Typography
                variant='body2'
                color={record.comment ? 'text.primary' : 'text.secondary'}
                sx={{ whiteSpace: 'pre-line' }}
              >
                {record.comment || 'Tidak ada komentar tertulis pada evaluasi ini.'}
              </Typography>
            </Box>

            <div className='flex justify-end gap-3'>
              {record.trainingId && (
                <Button
                  component={Link}
                  href={`/trainer/trainings/${record.trainingId}`}
                  variant='contained'
                  startIcon={<i className='tabler-layout-dashboard' />}
                  onClick={onClose}
                >
                  Buka Workspace Kelas
                </Button>
              )}
            </div>
          </>
        )}
      </Box>
    </Drawer>
  )
}

export default EvaluationDetailDrawer
