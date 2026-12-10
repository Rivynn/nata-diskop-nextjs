'use client'

import { useEffect, useState } from 'react'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Grid from '@mui/material/Grid'
import MenuItem from '@mui/material/MenuItem'

import CustomTextField from '@core/components/mui/TextField'

import type { ParticipantProfileData } from '@/hooks/participant/useParticipantDashboard'

type CompleteBiodataModalProps = {
  open: boolean
  onClose: () => void
  initialData: ParticipantProfileData
  saving: boolean
  error: string | null
  onSubmit: (values: ParticipantProfileData) => Promise<boolean>
}

const CompleteBiodataModal = ({
                                open,
                                onClose,
                                initialData,
                                saving,
                                error,
                                onSubmit
                              }: CompleteBiodataModalProps) => {
  const [form, setForm] = useState<ParticipantProfileData>(initialData)

  useEffect(() => {
    if (open) {
      setForm({
        fullName: initialData.fullName ?? '',
        nik: initialData.nik ?? '',
        phone: initialData.phone ?? '',
        birthPlace: initialData.birthPlace ?? '',
        birthDate: initialData.birthDate ? initialData.birthDate.slice(0, 10) : '',
        gender: initialData.gender ?? '',
        address: initialData.address ?? '',
        education: initialData.education ?? '',
        occupation: initialData.occupation ?? '',
        companyName: initialData.companyName ?? '',
        businessName: initialData.businessName ?? '',
        businessField: initialData.businessField ?? '',
        motivation: initialData.motivation ?? ''
      })
    }
  }, [open, initialData])

  const handleChange = (field: keyof ParticipantProfileData) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }))
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const ok = await onSubmit(form)
    if (ok) onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth='md' fullWidth>
      <form onSubmit={handleSave}>
        <DialogTitle>Lengkapi Biodata Peserta</DialogTitle>
        <DialogContent className='flex flex-col gap-4 pt-2'>
          <Alert severity='info'>
            Lengkapi data diri terlebih dahulu sebelum mendaftar pelatihan agar proses verifikasi admin berjalan lancar.
          </Alert>

          {error && <Alert severity='error'>{error}</Alert>}

          <Grid container spacing={4}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                required
                label='Nama Lengkap'
                value={form.fullName}
                onChange={handleChange('fullName')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                required
                label='NIK'
                placeholder='16 digit NIK'
                value={form.nik ?? ''}
                onChange={handleChange('nik')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                required
                label='No. HP / WhatsApp'
                placeholder='08xxxxxxxxxx'
                value={form.phone ?? ''}
                onChange={handleChange('phone')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                select
                fullWidth
                required
                label='Jenis Kelamin'
                value={form.gender ?? ''}
                onChange={handleChange('gender')}
              >
                <MenuItem value='MALE'>Laki-laki</MenuItem>
                <MenuItem value='FEMALE'>Perempuan</MenuItem>
              </CustomTextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Tempat Lahir'
                value={form.birthPlace ?? ''}
                onChange={handleChange('birthPlace')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                type='date'
                label='Tanggal Lahir'
                InputLabelProps={{ shrink: true }}
                value={form.birthDate ?? ''}
                onChange={handleChange('birthDate')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                required
                label='Pendidikan Terakhir'
                placeholder='SMA/SMK, D3, S1, dll.'
                value={form.education ?? ''}
                onChange={handleChange('education')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Pekerjaan / Status Saat Ini'
                placeholder='Pelajar, Karyawan, Wirausaha, Belum Bekerja'
                value={form.occupation ?? ''}
                onChange={handleChange('occupation')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Nama Usaha / Instansi (Opsional)'
                value={form.businessName ?? form.companyName ?? ''}
                onChange={handleChange('businessName')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Bidang Usaha (Opsional)'
                value={form.businessField ?? ''}
                onChange={handleChange('businessField')}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <CustomTextField
                fullWidth
                required
                multiline
                rows={2}
                label='Alamat Domisili'
                value={form.address ?? ''}
                onChange={handleChange('address')}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <CustomTextField
                fullWidth
                multiline
                rows={2}
                label='Tujuan / Motivasi Mengikuti Pelatihan'
                value={form.motivation ?? ''}
                onChange={handleChange('motivation')}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button variant='tonal' color='secondary' onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type='submit' variant='contained' disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Biodata'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default CompleteBiodataModal
