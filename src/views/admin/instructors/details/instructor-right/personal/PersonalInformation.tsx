'use client'

import { useState } from 'react'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

type Props = {
  detailsState?: UseInstructorDetailsReturn
}

const formatGenderLabel = (gender?: string) => {
  const val = (gender || '').trim().toUpperCase()
  if (val === 'MALE' || val === 'L' || val === 'LAKI-LAKI') return 'Laki-laki'
  if (val === 'FEMALE' || val === 'P' || val === 'PEREMPUAN') return 'Perempuan'
  return gender || '-'
}

const formatMaritalLabel = (status?: string) => {
  const val = (status || '').trim().toUpperCase()
  if (val === 'SINGLE') return 'Belum Menikah'
  if (val === 'MARRIED') return 'Menikah'
  if (val === 'DIVORCED') return 'Cerai Hidup'
  if (val === 'WIDOWED') return 'Cerai Mati'
  return status || '-'
}

const formatReligionLabel = (religion?: string) => {
  const val = (religion || '').trim().toUpperCase()
  const map: Record<string, string> = {
    ISLAM: 'Islam',
    KRISTEN: 'Kristen',
    KATOLIK: 'Katolik',
    HINDU: 'Hindu',
    BUDDHA: 'Buddha',
    KONGHUCU: 'Konghucu'
  }
  return map[val] || religion || '-'
}

const formatBirthDate = (iso?: string | null) => {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  })
}

const maskNikValue = (nik?: string) => {
  const clean = (nik || '').trim()
  if (!clean) return '-'
  if (clean.length <= 8) return '••••••••'
  return `${clean.slice(0, 4)}••••••••${clean.slice(-4)}`
}

const maskBirthDateValue = (iso?: string | null) => {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '-'

  const month = date.toLocaleDateString('id-ID', { month: 'long' })
  const year = date.getFullYear()
  return `•• ${month} ${year}`
}

const PersonalInformation = ({ detailsState }: Props) => {
  const [showSensitive, setShowSensitive] = useState(false)

  const detail = detailsState?.detail
  const profile = detail?.profile

  const fullName = detail?.fullName || '-'
  const nik = profile?.nik || ''
  const birthPlace = profile?.birthPlace || '-'
  const birthDateFull = formatBirthDate(profile?.birthDate)
  const gender = formatGenderLabel(profile?.gender)
  const nationality = profile?.nationality || 'Indonesia'
  const maritalStatus = formatMaritalLabel(profile?.maritalStatus)
  const religion = formatReligionLabel(profile?.religion)
  const isVerified = detail?.isVerified ?? false

  const maskedNik = maskNikValue(nik)
  const maskedBirthDate = maskBirthDateValue(profile?.birthDate)

  return (
    <Card>
      <CardContent className='flex flex-col gap-7'>
        {/* Header */}
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div className='flex items-center gap-4'>
            <CustomAvatar variant='rounded' skin='light' color='primary' size={50}>
              <i className='tabler-id-badge text-[1.5rem]' />
            </CustomAvatar>

            <div className='flex flex-col gap-1'>
              <Typography variant='h5'>Informasi Identitas</Typography>
              <Typography variant='body2' color='text.secondary'>
                Informasi pribadi dan identitas resmi pelatih.
              </Typography>
            </div>
          </div>

          <Chip
            size='small'
            variant='tonal'
            color={isVerified ? 'success' : 'secondary'}
            icon={<i className={isVerified ? 'tabler-shield-check' : 'tabler-shield-x'} />}
            label={isVerified ? 'Terverifikasi' : 'Belum Terverifikasi'}
          />
        </div>

        {/* Security Toolbar */}
        <div className='rounded-lg border border-divider bg-actionHover p-4'>
          <div className='flex flex-wrap items-center justify-between gap-4'>
            <div className='flex items-center gap-3'>
              <div className='flex bs-9 is-9 shrink-0 items-center justify-center rounded-lg bg-primary/10'>
                <i className='tabler-lock text-primary' />
              </div>

              <div className='flex flex-col gap-0.5'>
                <Typography variant='body2' className='font-medium'>
                  Data identitas terlindungi
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Informasi sensitif disamarkan secara default.
                </Typography>
              </div>
            </div>

            <Button
              size='small'
              variant='tonal'
              color={showSensitive ? 'secondary' : 'primary'}
              startIcon={<i className={showSensitive ? 'tabler-eye-off' : 'tabler-eye'} />}
              onClick={() => setShowSensitive(prev => !prev)}
            >
              {showSensitive ? 'Sembunyikan' : 'Tampilkan'}
            </Button>
          </div>
        </div>

        {/* Identity Section */}
        <div className='flex flex-col gap-5'>
          <div className='flex items-center gap-2'>
            <div className='flex bs-8 is-8 items-center justify-center rounded-md bg-primary/10'>
              <i className='tabler-user text-primary text-sm' />
            </div>
            <Typography variant='body1' className='font-medium'>
              Identitas Dasar
            </Typography>
          </div>

          <Divider />

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6'>
            {/* Full Name */}
            <div className='sm:col-span-2 flex items-start gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='primary' size={38}>
                <i className='tabler-user' />
              </CustomAvatar>

              <div className='flex flex-col min-is-0'>
                <Typography variant='caption' color='text.secondary'>
                  Nama Lengkap
                </Typography>
                <Typography variant='body2' className='font-medium mt-0.5'>
                  {fullName}
                </Typography>
              </div>
            </div>

            {/* NIK */}
            <div className='flex items-start gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='warning' size={38}>
                <i className='tabler-id' />
              </CustomAvatar>

              <div className='flex flex-col min-is-0'>
                <div className='flex items-center gap-1'>
                  <Typography variant='caption' color='text.secondary'>
                    NIK
                  </Typography>

                  <Tooltip title={showSensitive ? 'Sembunyikan NIK' : 'Tampilkan NIK'}>
                    <IconButton
                      size='small'
                      onClick={() => setShowSensitive(prev => !prev)}
                      className='mli-1'
                    >
                      <i
                        className={
                          showSensitive ? 'tabler-eye-off text-sm' : 'tabler-eye text-sm'
                        }
                      />
                    </IconButton>
                  </Tooltip>
                </div>

                <Typography variant='body2' className='font-medium mt-0.5'>
                  {showSensitive ? nik || '-' : maskedNik}
                </Typography>
              </div>
            </div>

            {/* Nationality */}
            <div className='flex items-start gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='info' size={38}>
                <i className='tabler-world' />
              </CustomAvatar>

              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Kewarganegaraan
                </Typography>
                <Typography variant='body2' className='font-medium mt-0.5'>
                  {nationality}
                </Typography>
              </div>
            </div>

            {/* Birth Place */}
            <div className='flex items-start gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='success' size={38}>
                <i className='tabler-map-pin' />
              </CustomAvatar>

              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Tempat Lahir
                </Typography>
                <Typography variant='body2' className='font-medium mt-0.5'>
                  {birthPlace}
                </Typography>
              </div>
            </div>

            {/* Birth Date */}
            <div className='flex items-start gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='secondary' size={38}>
                <i className='tabler-calendar' />
              </CustomAvatar>

              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Tanggal Lahir
                </Typography>
                <Typography variant='body2' className='font-medium mt-0.5'>
                  {showSensitive ? birthDateFull : maskedBirthDate}
                </Typography>
              </div>
            </div>

            {/* Gender */}
            <div className='flex items-start gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='info' size={38}>
                <i className='tabler-gender-male' />
              </CustomAvatar>

              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Jenis Kelamin
                </Typography>
                <Typography variant='body2' className='font-medium mt-0.5'>
                  {gender}
                </Typography>
              </div>
            </div>

            {/* Marital Status */}
            <div className='flex items-start gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='warning' size={38}>
                <i className='tabler-heart' />
              </CustomAvatar>

              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Status Pernikahan
                </Typography>
                <Typography variant='body2' className='font-medium mt-0.5'>
                  {maritalStatus}
                </Typography>
              </div>
            </div>

            {/* Religion */}
            <div className='flex items-start gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='secondary' size={38}>
                <i className='tabler-book' />
              </CustomAvatar>

              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Agama
                </Typography>
                <Typography variant='body2' className='font-medium mt-0.5'>
                  {religion}
                </Typography>
              </div>
            </div>
          </div>
        </div>

        {/* Verification */}
        <div
          className={`rounded-lg border p-4 ${
            isVerified
              ? 'border-success/20 bg-success/5'
              : 'border-divider bg-actionHover'
          }`}
        >
          <div className='flex items-start gap-3'>
            <CustomAvatar
              variant='rounded'
              skin='light'
              color={isVerified ? 'success' : 'secondary'}
              size={38}
            >
              <i className={isVerified ? 'tabler-shield-check' : 'tabler-shield-x'} />
            </CustomAvatar>

            <div className='flex flex-col gap-1'>
              <div className='flex flex-wrap items-center gap-2'>
                <Typography variant='body2' className='font-medium'>
                  {isVerified ? 'Identitas terverifikasi' : 'Identitas belum terverifikasi'}
                </Typography>

                <Chip
                  label={isVerified ? 'Verified' : 'Unverified'}
                  size='small'
                  variant='tonal'
                  color={isVerified ? 'success' : 'secondary'}
                />
              </div>

              <Typography variant='caption' color='text.secondary'>
                {isVerified
                  ? 'Data identitas pelatih telah melalui proses verifikasi dan dapat digunakan sebagai referensi administrasi.'
                  : 'Data identitas pelatih belum diverifikasi oleh admin.'}
              </Typography>
            </div>
          </div>
        </div>

        {/* Privacy Footer */}
        <Divider />

        <div className='flex items-start gap-2'>
          <i className='tabler-info-circle text-textSecondary text-lg' />
          <Typography variant='caption' color='text.secondary'>
            Data identitas bersifat terbatas. Akses dan penayangan informasi lengkap mengikuti hak
            akses pengguna.
          </Typography>
        </div>
      </CardContent>
    </Card>
  )
}

export default PersonalInformation
