'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'

// Core & Type Imports
import CustomTextField from '@core/components/mui/TextField'
import type { TrainerTrainingSessionItem } from '@/services/trainer/training-sessions.service'

export type OpenAttendanceConfig = {
  openedAt: string
  durationMinutes: number | null
  attendanceCode: string
}

type Props = {
  open: boolean
  session: TrainerTrainingSessionItem | null
  submitting: boolean
  onClose: () => void
  onConfirm: (config: OpenAttendanceConfig) => Promise<void> | void
}

const toDatetimeLocalNow = () => {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')

  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const generateAutoAttendanceCode = (sessionNumber?: number) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let randomPart = ''
  for (let i = 0; i < 6; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  const prefix = sessionNumber ? `S${sessionNumber}` : 'ABS'

  return `${prefix}-${randomPart}`
}

const OpenAttendanceModal = ({ open, session, submitting, onClose, onConfirm }: Props) => {
  const [openedAt, setOpenedAt] = useState<string>(toDatetimeLocalNow())
  const [durationOption, setDurationOption] = useState<string>('30')
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setFormError(null)
      setOpenedAt(toDatetimeLocalNow())
      setDurationOption('30')
    }
  }, [open, session])

  const handleSubmit = async () => {
    setFormError(null)
    if (!openedAt) {
      setFormError('Tanggal dan jam buka absensi wajib diisi.')
      return
    }

    const parsedDuration =
      durationOption === 'UNLIMITED' ? null : Math.max(5, Number(durationOption) || 30)

    await onConfirm({
      openedAt: new Date(openedAt).toISOString(),
      durationMinutes: parsedDuration,
      attendanceCode: generateAutoAttendanceCode(session?.sessionNumber)
    })
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth='sm' fullWidth>
      <DialogTitle sx={{ pb: 2 }}>
        <div className='flex items-center gap-2.5'>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'success.lighterOpacity',
              color: 'success.main'
            }}
          >
            <i className='tabler-calendar-check text-xl' />
          </Box>
          <div>
            <Typography component='div' variant='h6' fontWeight={700}>
              Buka Sesi Absensi Langsung
            </Typography>
            <Typography component='div' variant='caption' color='text.secondary'>
              Atur waktu mulai dan durasi buka absensi untuk sesi ini.
            </Typography>
          </div>
        </div>
      </DialogTitle>

      <DialogContent dividers className='flex flex-col gap-4 py-5'>
        {formError && (
          <Alert severity='error' sx={{ borderRadius: 2 }}>
            {formError}
          </Alert>
        )}

        {session && (
          <Box
            className='p-3.5 rounded-xl border flex items-center justify-between gap-3'
            sx={{ borderColor: 'divider', bgcolor: 'action.hover' }}
          >
            <div className='min-w-0'>
              <Typography component='div' variant='caption' fontWeight={700} color='primary.main'>
                SESI {session.sessionNumber}
              </Typography>
              <Typography component='div' variant='subtitle2' fontWeight={700} className='truncate'>
                {session.title}
              </Typography>
              <Typography component='div' variant='caption' color='text.secondary'>
                {session.location || 'Lokasi belum diatur'}
              </Typography>
            </div>

            <Typography
              component='div'
              variant='caption'
              fontWeight={600}
              color='text.secondary'
              className='shrink-0'
            >
              {session.counts.total} Peserta
            </Typography>
          </Box>
        )}

        <Grid container spacing={4}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              required
              type='datetime-local'
              label='Dibuka Tanggal & Jam'
              value={openedAt}
              onChange={e => setOpenedAt(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label='Durasi Sesi Absen Dibuka'
              value={durationOption}
              onChange={e => setDurationOption(e.target.value)}
            >
              <MenuItem value='15'>15 Menit</MenuItem>
              <MenuItem value='30'>30 Menit</MenuItem>
              <MenuItem value='45'>45 Menit</MenuItem>
              <MenuItem value='60'>60 Menit (1 Jam)</MenuItem>
              <MenuItem value='90'>90 Menit</MenuItem>
              <MenuItem value='120'>120 Menit (2 Jam)</MenuItem>
              <MenuItem value='UNLIMITED'>Selama Sesi Berlangsung</MenuItem>
            </CustomTextField>
          </Grid>
        </Grid>

        <Alert severity='info' variant='outlined' sx={{ borderRadius: 2 }}>
          Kode absensi akan dibuat otomatis saat sesi dibuka dan langsung tampil bersama{' '}
          <strong>QR Code</strong> di layar. Peserta dapat absen mandiri via QR/kode, dan pelatih
          tetap bisa membantu mengatur kehadiran secara manual.
        </Alert>
      </DialogContent>

      <DialogActions className='px-6 py-4'>
        <Button variant='tonal' color='secondary' onClick={onClose} disabled={submitting}>
          Batal
        </Button>
        <Button
          variant='contained'
          color='success'
          startIcon={<i className='tabler-player-play' />}
          disabled={submitting}
          onClick={handleSubmit}
        >
          {submitting ? 'Membuka...' : 'Buka Absensi Sekarang'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default OpenAttendanceModal
