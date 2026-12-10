'use client'

import { useEffect, useMemo, useState } from 'react'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import { useParticipantProfile } from '@/hooks/participant/useParticipantProfile'
import type { UpdateParticipantProfileInput } from '@/services/participant/participantProfile.service'

const EMPTY_FORM: UpdateParticipantProfileInput = {
  fullName: '',
  nik: '',
  phone: '',
  birthPlace: '',
  birthDate: '',
  gender: '',
  nationality: 'Indonesia',
  maritalStatus: '',
  religion: '',
  provinceCode: '',
  provinceName: '',
  regencyCode: '',
  regencyName: '',
  districtCode: '',
  districtName: '',
  villageCode: '',
  villageName: '',
  address: '',
  postalCode: '',
  avatarUrl: '',
  institution: '',
  education: '',
  major: '',
  graduationYear: '',
  occupation: '',
  companyName: '',
  position: '',
  businessName: '',
  businessField: '',
  interest: '',
  purpose: '',
  motivation: '',
  notes: ''
}

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() ?? '')
    .join('') || 'PS'

const getVerificationMeta = (status?: string) => {
  switch (status) {
    case 'VERIFIED':
      return { label: 'Terverifikasi', color: 'success' as const, icon: 'tabler-circle-check' }
    case 'REJECTED':
      return { label: 'Perlu Perbaikan', color: 'error' as const, icon: 'tabler-alert-circle' }
    case 'PENDING':
    default:
      return { label: 'Menunggu Verifikasi', color: 'warning' as const, icon: 'tabler-clock-hour-4' }
  }
}

const ParticipantProfileView = () => {
  const { data, loading, saving, error, successMessage, clearMessages, saveProfile } =
    useParticipantProfile()

  const [activeTab, setActiveTab] = useState<'personal' | 'career' | 'goals'>('personal')
  const [form, setForm] = useState<UpdateParticipantProfileInput>(EMPTY_FORM)

  useEffect(() => {
    if (!data) return
    setForm({
      fullName: data.user.fullName,
      nik: data.baseProfile.nik,
      phone: data.baseProfile.phone,
      birthPlace: data.baseProfile.birthPlace,
      birthDate: data.baseProfile.birthDate,
      gender: data.baseProfile.gender,
      nationality: data.baseProfile.nationality || 'Indonesia',
      maritalStatus: data.baseProfile.maritalStatus,
      religion: data.baseProfile.religion,
      provinceCode: data.baseProfile.provinceCode,
      provinceName: data.baseProfile.provinceName,
      regencyCode: data.baseProfile.regencyCode,
      regencyName: data.baseProfile.regencyName,
      districtCode: data.baseProfile.districtCode,
      districtName: data.baseProfile.districtName,
      villageCode: data.baseProfile.villageCode,
      villageName: data.baseProfile.villageName,
      address: data.baseProfile.address,
      postalCode: data.baseProfile.postalCode,
      avatarUrl: data.baseProfile.avatarUrl,
      institution: data.participantProfile.institution,
      education: data.participantProfile.education,
      major: data.participantProfile.major,
      graduationYear: data.participantProfile.graduationYear,
      occupation: data.participantProfile.occupation,
      companyName: data.participantProfile.companyName,
      position: data.participantProfile.position,
      businessName: data.participantProfile.businessName,
      businessField: data.participantProfile.businessField,
      interest: data.participantProfile.interest,
      purpose: data.participantProfile.purpose,
      motivation: data.participantProfile.motivation,
      notes: data.participantProfile.notes
    })
  }, [data])

  const completeness = useMemo(() => {
    const checks = [
      Boolean(form.fullName?.trim()),
      Boolean(form.nik?.trim()),
      Boolean(form.phone?.trim()),
      Boolean(form.birthPlace?.trim() && form.birthDate?.trim()),
      Boolean(form.gender?.trim()),
      Boolean(form.address?.trim()),
      Boolean(form.education?.trim()),
      Boolean(form.occupation?.trim() || form.businessName?.trim()),
      Boolean(form.interest?.trim() || form.purpose?.trim()),
      Boolean(form.motivation?.trim())
    ]
    const done = checks.filter(Boolean).length
    return Math.round((done / checks.length) * 100)
  }, [form])

  const setField = <K extends keyof UpdateParticipantProfileInput>(
    key: K,
    value: UpdateParticipantProfileInput[K]
  ) => {
    clearMessages()
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await saveProfile(form)
  }

  if (loading && !data) {
    return (
      <Box className='flex justify-center py-16'>
        <CircularProgress size={30} />
      </Box>
    )
  }

  const verMeta = getVerificationMeta(data?.participantProfile.verificationStatus)

  return (
    <form onSubmit={handleSubmit}>
      <Grid container spacing={5}>
        {(error || successMessage) && (
          <Grid size={{ xs: 12 }}>
            {error && (
              <Alert severity='error' onClose={clearMessages}>
                {error}
              </Alert>
            )}
            {successMessage && (
              <Alert severity='success' onClose={clearMessages}>
                {successMessage}
              </Alert>
            )}
          </Grid>
        )}

        {data?.participantProfile.verificationStatus === 'REJECTED' &&
          data.participantProfile.verificationNotes && (
            <Grid size={{ xs: 12 }}>
              <Alert severity='warning'>
                <strong>Catatan Verifikasi:</strong> {data.participantProfile.verificationNotes}
              </Alert>
            </Grid>
          )}

        {/* Kolom Kiri: Kartu Ringkasan Peserta (Gaya Vuexy) */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent className='flex flex-col items-center text-center pt-7 pb-5 px-5'>
              <CustomAvatar
                src={form.avatarUrl || undefined}
                skin='light'
                color='primary'
                variant='rounded'
                size={92}
                className='text-2xl font-bold mb-3'
              >
                {getInitials(form.fullName || data?.user.fullName || 'PS')}
              </CustomAvatar>

              <Typography variant='h5' className='font-bold'>
                {form.fullName || data?.user.fullName}
              </Typography>

              <Typography variant='body2' color='text.secondary' className='mb-3'>
                {data?.user.email || '-'}
              </Typography>

              <div className='flex flex-wrap items-center justify-center gap-2 mb-4'>
                <Chip
                  size='small'
                  variant='tonal'
                  color={verMeta.color}
                  icon={<i className={`${verMeta.icon} text-[14px]`} />}
                  label={verMeta.label}
                />
                {data?.participantProfile.participantCode && (
                  <Chip
                    size='small'
                    variant='outlined'
                    label={`ID: ${data.participantProfile.participantCode}`}
                  />
                )}
              </div>

              {/* Kelengkapan Biodata */}
              <Box className='w-full text-left rounded-lg border border-divider p-3.5 mb-4'>
                <div className='flex items-center justify-between mb-1.5'>
                  <Typography variant='caption' className='font-semibold'>
                    Kelengkapan Biodata
                  </Typography>
                  <Typography variant='caption' color='primary.main' className='font-bold'>
                    {completeness}%
                  </Typography>
                </div>
                <LinearProgress
                  variant='determinate'
                  value={completeness}
                  color={completeness >= 80 ? 'success' : 'primary'}
                  className='bs-2 rounded'
                />
              </Box>

              <Divider className='w-full mb-4' />

              <div className='w-full flex flex-col gap-2.5 text-left'>
                <div className='flex items-center justify-between gap-2 text-sm'>
                  <Typography variant='caption' color='text.secondary'>
                    No. Telepon
                  </Typography>
                  <Typography variant='body2' className='font-medium'>
                    {form.phone || '-'}
                  </Typography>
                </div>
                <div className='flex items-center justify-between gap-2 text-sm'>
                  <Typography variant='caption' color='text.secondary'>
                    Pendidikan
                  </Typography>
                  <Typography variant='body2' className='font-medium'>
                    {form.education || '-'}
                  </Typography>
                </div>
                <div className='flex items-center justify-between gap-2 text-sm'>
                  <Typography variant='caption' color='text.secondary'>
                    Pekerjaan
                  </Typography>
                  <Typography variant='body2' className='font-medium'>
                    {form.occupation || '-'}
                  </Typography>
                </div>
                <div className='flex items-center justify-between gap-2 text-sm'>
                  <Typography variant='caption' color='text.secondary'>
                    Usaha / UMKM
                  </Typography>
                  <Typography variant='body2' className='font-medium'>
                    {form.businessName || '-'}
                  </Typography>
                </div>
              </div>
            </CardContent>
          </Card>
        </Grid>

        {/* Kolom Kanan: Tab Form Biodata */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <Box className='px-5 pt-3 border-be'>
              <Tabs
                value={activeTab}
                onChange={(_, val) => setActiveTab(val)}
                variant='scrollable'
                scrollButtons='auto'
              >
                <Tab
                  value='personal'
                  label='Biodata & Alamat'
                  icon={<i className='tabler-user text-[18px]' />}
                  iconPosition='start'
                />
                <Tab
                  value='career'
                  label='Pendidikan, Pekerjaan & Usaha'
                  icon={<i className='tabler-briefcase text-[18px]' />}
                  iconPosition='start'
                />
                <Tab
                  value='goals'
                  label='Minat & Tujuan Pelatihan'
                  icon={<i className='tabler-target text-[18px]' />}
                  iconPosition='start'
                />
              </Tabs>
            </Box>

            <CardContent className='p-5 sm:p-6'>
              {activeTab === 'personal' && (
                <Grid container spacing={4}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      required
                      label='Nama Lengkap'
                      value={form.fullName}
                      onChange={e => setField('fullName', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='NIK'
                      placeholder='16 digit NIK'
                      value={form.nik}
                      onChange={e => setField('nik', e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='No. WhatsApp / Telepon'
                      placeholder='08xxxxxxxxxx'
                      value={form.phone}
                      onChange={e => setField('phone', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      select
                      fullWidth
                      label='Jenis Kelamin'
                      value={form.gender}
                      onChange={e => setField('gender', e.target.value)}
                    >
                      <MenuItem value=''>Pilih Jenis Kelamin</MenuItem>
                      <MenuItem value='MALE'>Laki-laki</MenuItem>
                      <MenuItem value='FEMALE'>Perempuan</MenuItem>
                    </CustomTextField>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Tempat Lahir'
                      value={form.birthPlace}
                      onChange={e => setField('birthPlace', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      type='date'
                      label='Tanggal Lahir'
                      slotProps={{ inputLabel: { shrink: true } }}
                      value={form.birthDate}
                      onChange={e => setField('birthDate', e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <CustomTextField
                      select
                      fullWidth
                      label='Agama'
                      value={form.religion}
                      onChange={e => setField('religion', e.target.value)}
                    >
                      <MenuItem value=''>Pilih Agama</MenuItem>
                      <MenuItem value='ISLAM'>Islam</MenuItem>
                      <MenuItem value='KRISTEN'>Kristen</MenuItem>
                      <MenuItem value='KATOLIK'>Katolik</MenuItem>
                      <MenuItem value='HINDU'>Hindu</MenuItem>
                      <MenuItem value='BUDDHA'>Buddha</MenuItem>
                      <MenuItem value='KONGHUCU'>Konghucu</MenuItem>
                    </CustomTextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <CustomTextField
                      select
                      fullWidth
                      label='Status Pernikahan'
                      value={form.maritalStatus}
                      onChange={e => setField('maritalStatus', e.target.value)}
                    >
                      <MenuItem value=''>Pilih Status</MenuItem>
                      <MenuItem value='SINGLE'>Belum Menikah</MenuItem>
                      <MenuItem value='MARRIED'>Menikah</MenuItem>
                      <MenuItem value='DIVORCED'>Cerai</MenuItem>
                      <MenuItem value='WIDOWED'>Duda / Janda</MenuItem>
                    </CustomTextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <CustomTextField
                      fullWidth
                      label='Kewarganegaraan'
                      value={form.nationality}
                      onChange={e => setField('nationality', e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <Divider className='my-1' />
                    <Typography variant='subtitle2' color='text.secondary' className='font-semibold mt-2'>
                      DOMISILI / ALAMAT
                    </Typography>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Provinsi'
                      value={form.provinceName}
                      onChange={e => setField('provinceName', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Kabupaten / Kota'
                      value={form.regencyName}
                      onChange={e => setField('regencyName', e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <CustomTextField
                      fullWidth
                      label='Kecamatan'
                      value={form.districtName}
                      onChange={e => setField('districtName', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <CustomTextField
                      fullWidth
                      label='Kelurahan / Desa'
                      value={form.villageName}
                      onChange={e => setField('villageName', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <CustomTextField
                      fullWidth
                      label='Kode Pos'
                      value={form.postalCode}
                      onChange={e => setField('postalCode', e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <CustomTextField
                      fullWidth
                      multiline
                      rows={2}
                      label='Alamat Lengkap (Jalan, RT/RW)'
                      value={form.address}
                      onChange={e => setField('address', e.target.value)}
                    />
                  </Grid>
                </Grid>
              )}

              {activeTab === 'career' && (
                <Grid container spacing={4}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <CustomTextField
                      fullWidth
                      label='Pendidikan Terakhir'
                      placeholder='SMA/SMK, D3, S1, S2...'
                      value={form.education}
                      onChange={e => setField('education', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 5 }}>
                    <CustomTextField
                      fullWidth
                      label='Jurusan / Program Studi'
                      value={form.major}
                      onChange={e => setField('major', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <CustomTextField
                      fullWidth
                      label='Tahun Lulus'
                      placeholder='2024'
                      value={form.graduationYear}
                      onChange={e => setField('graduationYear', e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Asal Sekolah / Kampus / Instansi'
                      value={form.institution}
                      onChange={e => setField('institution', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Pekerjaan / Status Saat Ini'
                      placeholder='Wirausaha, Karyawan, Pencari Kerja, Mahasiswa...'
                      value={form.occupation}
                      onChange={e => setField('occupation', e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Nama Perusahaan / Instansi Kerja'
                      value={form.companyName}
                      onChange={e => setField('companyName', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Jabatan / Posisi'
                      value={form.position}
                      onChange={e => setField('position', e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Nama Usaha / UMKM'
                      value={form.businessName}
                      onChange={e => setField('businessName', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Bidang Usaha'
                      placeholder='Kuliner, Kriya, Jasa, Digital...'
                      value={form.businessField}
                      onChange={e => setField('businessField', e.target.value)}
                    />
                  </Grid>
                </Grid>
              )}

              {activeTab === 'goals' && (
                <Grid container spacing={4}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Bidang Minat Pelatihan'
                      placeholder='Digital Marketing, Manajemen Keuangan, Kuliner...'
                      value={form.interest}
                      onChange={e => setField('interest', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Tujuan Mengikuti Pelatihan'
                      placeholder='Pengembangan usaha, peningkatan skill kerja...'
                      value={form.purpose}
                      onChange={e => setField('purpose', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <CustomTextField
                      fullWidth
                      multiline
                      rows={3}
                      label='Motivasi Mengikuti Pelatihan'
                      value={form.motivation}
                      onChange={e => setField('motivation', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <CustomTextField
                      fullWidth
                      multiline
                      rows={2}
                      label='Catatan Tambahan (Opsional)'
                      value={form.notes}
                      onChange={e => setField('notes', e.target.value)}
                    />
                  </Grid>
                </Grid>
              )}

              <Divider className='my-5' />

              <div className='flex items-center justify-end gap-3'>
                <Button
                  type='button'
                  variant='tonal'
                  color='secondary'
                  disabled={saving || !data}
                  onClick={() => {
                    if (!data) return
                    clearMessages()
                    setForm({
                      ...EMPTY_FORM,
                      fullName: data.user.fullName,
                      ...data.baseProfile,
                      ...data.participantProfile,
                      institution: data.participantProfile.institution,
                      education: data.participantProfile.education,
                      major: data.participantProfile.major,
                      graduationYear: data.participantProfile.graduationYear,
                      occupation: data.participantProfile.occupation,
                      companyName: data.participantProfile.companyName,
                      position: data.participantProfile.position,
                      businessName: data.participantProfile.businessName,
                      businessField: data.participantProfile.businessField,
                      interest: data.participantProfile.interest,
                      purpose: data.participantProfile.purpose,
                      motivation: data.participantProfile.motivation,
                      notes: data.participantProfile.notes
                    })
                  }}
                >
                  Reset Perubahan
                </Button>

                <Button
                  type='submit'
                  variant='contained'
                  disabled={saving}
                  startIcon={
                    saving ? (
                      <CircularProgress size={16} color='inherit' />
                    ) : (
                      <i className='tabler-device-floppy' />
                    )
                  }
                >
                  {saving ? 'Menyimpan...' : 'Simpan Biodata'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </form>
  )
}

export default ParticipantProfileView
