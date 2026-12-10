'use client'

import { useState } from 'react'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'

import CustomAvatar from '@core/components/mui/Avatar'
import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

type Props = {
  detailsState?: UseInstructorDetailsReturn
}

const maskEmailValue = (email?: string) => {
  const clean = (email || '').trim()
  if (!clean) return '-'
  const [local, domain] = clean.split('@')
  if (!local || !domain) return '•••'
  const prefix = local.slice(0, 2)
  const suffix = local.length > 2 ? local.slice(-1) : ''
  return `${prefix}•••${suffix}@${domain}`
}

const maskPhoneValue = (phone?: string) => {
  const clean = (phone || '').trim()
  if (!clean) return '-'
  const digits = clean.replace(/\D/g, '')
  if (digits.length <= 6) return '••••'
  return `${digits.slice(0, 5)} •••• ${digits.slice(-4)}`
}

const maskAddressValue = (address?: string) => {
  const clean = (address || '').trim()
  if (!clean) return '-'
  if (clean.length <= 12) return '••••••••'
  return `${clean.slice(0, 10)} ••• ${clean.slice(-16)}`
}

const ContactInformation = ({ detailsState }: Props) => {
  const [showSensitive, setShowSensitive] = useState(false)

  const detail = detailsState?.detail
  const profile = detail?.profile

  const email = detail?.email || ''
  const phone = profile?.phone || ''
  const address = profile?.address || ''
  const district = profile?.district?.name || '-'
  const city = profile?.regency?.name || '-'
  const province = profile?.province?.name || '-'
  const postalCode = profile?.postalCode || '-'

  const maskedEmail = maskEmailValue(email)
  const maskedPhone = maskPhoneValue(phone)
  const maskedAddress = maskAddressValue(address)

  return (
    <Card>
      <CardContent className='flex flex-col gap-7'>
        {/* Header */}
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div className='flex items-center gap-4'>
            <CustomAvatar variant='rounded' skin='light' color='info' size={50}>
              <i className='tabler-address-book text-[1.5rem]' />
            </CustomAvatar>

            <div className='flex flex-col gap-1'>
              <Typography variant='h5'>Kontak & Alamat</Typography>
              <Typography variant='body2' color='text.secondary'>
                Informasi komunikasi dan domisili pelatih.
              </Typography>
            </div>
          </div>

          <Chip
            size='small'
            variant='tonal'
            color='success'
            icon={<i className='tabler-shield-check' />}
            label='Terlindungi'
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
                  Informasi sensitif
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Data kontak disamarkan secara default.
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

        {/* Contact Section */}
        <div className='flex flex-col gap-5'>
          <div className='flex items-center gap-2'>
            <div className='flex bs-8 is-8 items-center justify-center rounded-md bg-info/10'>
              <i className='tabler-phone text-info text-sm' />
            </div>
            <Typography variant='body1' className='font-medium'>
              Informasi Kontak
            </Typography>
          </div>

          <Divider />

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6'>
            {/* Email */}
            <div className='flex items-start gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='primary' size={38}>
                <i className='tabler-mail' />
              </CustomAvatar>

              <div className='flex flex-col min-is-0'>
                <Typography variant='caption' color='text.secondary'>
                  Email
                </Typography>
                <Typography variant='body2' className='font-medium mt-0.5 break-all'>
                  {showSensitive ? email || '-' : maskedEmail}
                </Typography>
              </div>
            </div>

            {/* Phone */}
            <div className='flex items-start gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='success' size={38}>
                <i className='tabler-device-mobile' />
              </CustomAvatar>

              <div className='flex flex-col'>
                <Typography variant='caption' color='text.secondary'>
                  Nomor HP
                </Typography>
                <Typography variant='body2' className='font-medium mt-0.5'>
                  {showSensitive ? phone || '-' : maskedPhone}
                </Typography>
              </div>
            </div>

            {/* Address */}
            <div className='sm:col-span-2 flex items-start gap-3'>
              <CustomAvatar variant='rounded' skin='light' color='warning' size={38}>
                <i className='tabler-map-pin' />
              </CustomAvatar>

              <div className='flex flex-col min-is-0'>
                <Typography variant='caption' color='text.secondary'>
                  Alamat
                </Typography>
                <Typography variant='body2' className='font-medium mt-0.5'>
                  {showSensitive ? address || '-' : maskedAddress}
                </Typography>
              </div>
            </div>
          </div>
        </div>

        {/* Location Section */}
        <div className='flex flex-col gap-5'>
          <div className='flex items-center gap-2'>
            <div className='flex bs-8 is-8 items-center justify-center rounded-md bg-success/10'>
              <i className='tabler-map text-success text-sm' />
            </div>
            <Typography variant='body1' className='font-medium'>
              Domisili
            </Typography>
          </div>

          <Divider />

          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5'>
            <div className='flex flex-col gap-1'>
              <Typography variant='caption' color='text.secondary'>
                Kecamatan
              </Typography>
              <Typography variant='body2' className='font-medium'>
                {district}
              </Typography>
            </div>

            <div className='flex flex-col gap-1'>
              <Typography variant='caption' color='text.secondary'>
                Kota / Kabupaten
              </Typography>
              <Typography variant='body2' className='font-medium'>
                {city}
              </Typography>
            </div>

            <div className='flex flex-col gap-1'>
              <Typography variant='caption' color='text.secondary'>
                Provinsi
              </Typography>
              <Typography variant='body2' className='font-medium'>
                {province}
              </Typography>
            </div>

            <div className='flex flex-col gap-1'>
              <Typography variant='caption' color='text.secondary'>
                Kode Pos
              </Typography>
              <Typography variant='body2' className='font-medium'>
                {postalCode}
              </Typography>
            </div>
          </div>
        </div>

        {/* Privacy Footer */}
        <Divider />

        <div className='flex items-start gap-3'>
          <i className='tabler-info-circle text-textSecondary text-lg' />
          <Typography variant='caption' color='text.secondary'>
            Data kontak merupakan informasi pribadi. Penayangan data lengkap dibatasi berdasarkan
            hak akses pengguna.
          </Typography>
        </div>
      </CardContent>
    </Card>
  )
}

export default ContactInformation
