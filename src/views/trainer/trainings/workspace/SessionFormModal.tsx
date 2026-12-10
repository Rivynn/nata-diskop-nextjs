'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'

// Core & Type Imports
import CustomTextField from '@core/components/mui/TextField'
import type { TrainerTrainingSessionItem } from '@/services/trainer/training-sessions.service'

type Props = {
  open: boolean
  editingSession: TrainerTrainingSessionItem | null
  submitting: boolean
  onClose: () => void
  onSubmit: (payload: {
    title: string
    description: string
    sessionDate: string
    location: string
    status?: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
    notes: string
  }) => Promise<void> | void
}

const toDatetimeLocal = (iso?: string) => {
  const d = iso ? new Date(iso) : new Date()
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')

  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const SessionFormModal = ({
                            open,
                            editingSession,
                            submitting,
                            onClose,
                            onSubmit
                          }: Props) => {
  const isEdit = Boolean(editingSession)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [sessionDate, setSessionDate] = useState('')
  const [location, setLocation] = useState('')
  const [status, setStatus] = useState<'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'>(
    'SCHEDULED'
  )
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setFormError(null)
      if (editingSession) {
        setTitle(editingSession.title)
        setDescription(editingSession.description ?? '')
        setSessionDate(toDatetimeLocal(editingSession.sessionDate))
        setLocation(editingSession.location ?? '')
        setStatus(editingSession.status)
        setNotes('')
      } else {
        setTitle('')
        setDescription('')
        setSessionDate(toDatetimeLocal())
        setLocation('')
        setStatus('SCHEDULED')
        setNotes('')
      }
    }
  }, [open, editingSession])

  const handleSave = async () => {
    setFormError(null)

    if (!title.trim()) {
      setFormError('Judul sesi wajib diisi.')
      return
    }
    if (!sessionDate) {
      setFormError('Tanggal dan waktu sesi wajib diisi.')
      return
    }
    if (isEdit && !notes.trim()) {
      setFormError('Catatan perubahan wajib diisi saat mengedit sesi.')
      return
    }

    await onSubmit({
      title: title.trim(),
      description: description.trim(),
      sessionDate,
      location: location.trim(),
      ...(isEdit ? { status } : {}),
      notes: notes.trim()
    })
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth='sm' fullWidth>
      <DialogTitle>
        {isEdit
          ? `Edit Sesi Pertemuan ke-${editingSession?.sessionNumber}`
          : 'Tambah Sesi Pertemuan Baru'}
      </DialogTitle>

      <DialogContent className='flex flex-col gap-4 pt-2'>
        {formError && <Alert severity='error'>{formError}</Alert>}

        <Grid container spacing={4}>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              required
              label='Judul Sesi'
              placeholder='Contoh: Pertemuan 1 — Pengenalan & Praktik Dasar'
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              required
              type='datetime-local'
              label='Tanggal & Waktu Sesi'
              value={sessionDate}
              onChange={e => setSessionDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Lokasi / Ruang / Tautan'
              placeholder='Contoh: Ruang Pelatihan A atau Zoom'
              value={location}
              onChange={e => setLocation(e.target.value)}
            />
          </Grid>

          {isEdit && (
            <Grid size={{ xs: 12 }}>
              <CustomTextField
                select
                fullWidth
                label='Status Sesi'
                value={status}
                onChange={e =>
                  setStatus(
                    e.target.value as 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
                  )
                }
              >
                <MenuItem value='SCHEDULED'>Terjadwal</MenuItem>
                <MenuItem value='ONGOING'>Sedang Berlangsung (Absensi Dibuka)</MenuItem>
                <MenuItem value='COMPLETED'>Selesai</MenuItem>
                <MenuItem value='CANCELLED'>Dibatalkan</MenuItem>
              </CustomTextField>
            </Grid>
          )}

          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              rows={2}
              label='Deskripsi Sesi (Opsional)'
              placeholder='Ringkasan agenda atau catatan sesi...'
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </Grid>

          {isEdit && (
            <Grid size={{ xs: 12 }}>
              <CustomTextField
                fullWidth
                required
                multiline
                rows={2}
                label='Catatan Perubahan Sesi'
                placeholder='Wajib diisi: jelaskan alasan perubahan jadwal, lokasi, atau status sesi...'
                value={notes}
                onChange={e => setNotes(e.target.value)}
              />
            </Grid>
          )}
        </Grid>
      </DialogContent>

      <DialogActions className='px-6 pb-5'>
        <Button variant='tonal' color='secondary' onClick={onClose} disabled={submitting}>
          Batal
        </Button>
        <Button variant='contained' onClick={handleSave} disabled={submitting}>
          {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Tambah Sesi'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default SessionFormModal
