'use client'

import { useEffect, useState } from 'react'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'

import CustomTextField from '@core/components/mui/TextField'
import type { ParticipantListItemType } from '@/types/apps/participantTypes'

type Props = {
  open: boolean
  participant: ParticipantListItemType | null
  onClose: () => void
  onSaved: (saved: ParticipantListItemType, mode: 'create' | 'edit') => Promise<void> | void
}

const EDUCATION_OPTIONS = [
  'SD/MI',
  'SMP/MTs',
  'SMA/SMK/MA',
  'D1/D2/D3',
  'D4/S1',
  'S2',
  'S3'
]

export default function ParticipantFormDialog({ open, participant, onClose, onSaved }: Props) {
  const isEdit = Boolean(participant)

  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [nik, setNik] = useState('')
  const [education, setEducation] = useState('')
  const [institution, setInstitution] = useState('')
  const [major, setMajor] = useState('')
  const [occupation, setOccupation] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [businessField, setBusinessField] = useState('')
  const [verificationStatus, setVerificationStatus] = useState('VERIFIED')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (participant) {
      setFullName(participant.fullName ?? '')
      setUsername(participant.username ?? '')
      setEmail(participant.email ?? '')
      setPassword('')
      setPhone(participant.phone ?? '')
      setNik(participant.nik ?? '')
      setEducation(participant.education ?? '')
      setInstitution(participant.institution ?? '')
      setMajor(participant.major ?? '')
      setOccupation(participant.occupation ?? '')
      setBusinessName(participant.businessName ?? '')
      setBusinessField(participant.businessField ?? '')
      setVerificationStatus(participant.verificationStatus ?? 'PENDING')
    } else {
      setFullName('')
      setUsername('')
      setEmail('')
      setPassword('')
      setPhone('')
      setNik('')
      setEducation('')
      setInstitution('')
      setMajor('')
      setOccupation('')
      setBusinessName('')
      setBusinessField('')
      setVerificationStatus('VERIFIED')
    }
  }, [open, participant])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const endpoint = isEdit && participant
        ? `/api/admin/participants/${encodeURIComponent(participant.id)}`
        : '/api/admin/participants'
      const method = isEdit ? 'PATCH' : 'POST'

      const payload: Record<string, unknown> = {
        fullName: fullName.trim(),
        username: username.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        nik: nik.trim() || null,
        education: education || null,
        institution: institution.trim() || null,
        major: major.trim() || null,
        occupation: occupation.trim() || null,
        businessName: businessName.trim() || null,
        businessField: businessField.trim() || null,
        verificationStatus
      }

      if (!isEdit || password.trim()) {
        payload.password = password
      }

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      })

      const json = await res.json().catch(() => null)

      if (!res.ok || !json?.success || !json?.data) {
        setError(json?.message || 'Gagal menyimpan data peserta.')
        setSubmitting(false)

        return
      }

      await onSaved(json.data as ParticipantListItemType, isEdit ? 'edit' : 'create')
      onClose()
    } catch {
      setError('Terjadi kesalahan jaringan saat menyimpan peserta.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onClose={() => !submitting && onClose()} maxWidth='md' fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>
          {isEdit ? `Edit Data Peserta: ${participant?.fullName}` : 'Tambah Peserta Baru'}
        </DialogTitle>
        <DialogContent className='flex flex-col gap-4 pt-2'>
          {error ? <Alert severity='error'>{error}</Alert> : null}

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                required
                label='Nama Lengkap'
                value={fullName}
                onChange={e => setFullName(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                required
                label='Username'
                placeholder='contoh: budi.santoso'
                value={username}
                onChange={e => setUsername(e.target.value.toLowerCase())}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                type='email'
                label='Email'
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                type='password'
                required={!isEdit}
                label={isEdit ? 'Kata Sandi Baru (Opsional)' : 'Kata Sandi'}
                placeholder={isEdit ? 'Kosongkan jika tidak diganti' : 'Minimal 8 karakter'}
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='No. HP / WhatsApp'
                value={phone}
                onChange={e => setPhone(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='NIK (16 Digit)'
                value={nik}
                onChange={e => setNik(e.target.value.replace(/\D/g, '').slice(0, 16))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                select
                fullWidth
                label='Pendidikan Terakhir'
                value={education}
                onChange={e => setEducation(e.target.value)}
              >
                <MenuItem value=''>Pilih Pendidikan</MenuItem>
                {EDUCATION_OPTIONS.map(opt => (
                  <MenuItem key={opt} value={opt}>
                    {opt}
                  </MenuItem>
                ))}
              </CustomTextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Institusi / Sekolah / Kampus'
                value={institution}
                onChange={e => setInstitution(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Jurusan / Bidang Studi'
                value={major}
                onChange={e => setMajor(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Pekerjaan / Status'
                value={occupation}
                onChange={e => setOccupation(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Nama Usaha / UMKM (Opsional)'
                value={businessName}
                onChange={e => setBusinessName(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                select
                fullWidth
                label='Status Verifikasi'
                value={verificationStatus}
                onChange={e => setVerificationStatus(e.target.value)}
              >
                <MenuItem value='VERIFIED'>Terverifikasi & Aktif</MenuItem>
                <MenuItem value='PENDING'>Pending Verifikasi</MenuItem>
                <MenuItem value='REJECTED'>Ditolak</MenuItem>
              </CustomTextField>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions className='px-6 pb-5'>
          <Button onClick={onClose} disabled={submitting} color='secondary'>
            Batal
          </Button>
          <Button type='submit' variant='contained' disabled={submitting}>
            {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Tambah Peserta'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
