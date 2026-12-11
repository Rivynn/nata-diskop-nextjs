'use client'

import { useState } from 'react'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import InputAdornment from '@mui/material/InputAdornment'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import type { VerifiedSignaturePayload } from '@/services/signature.service'

type Props = {
  initialCode: string
  signature: VerifiedSignaturePayload | null
}

const formatDateIndo = (value?: string | null) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const VerifySignatureView = ({ initialCode, signature }: Props) => {
  const [codeInput, setCodeInput] = useState(initialCode)

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = codeInput.trim()
    if (!clean) return
    window.location.href = `/verify/signature/${encodeURIComponent(clean)}`
  }

  const isRevoked = Boolean(signature?.revokedAt)
  const isActive = Boolean(signature?.isActive && !isRevoked)

  const statusConfig = !signature
    ? {
        title: 'Tanda Tangan Tidak Ditemukan',
        subtitle: 'ID tanda tangan digital tidak terdaftar atau telah dihapus dari sistem.',
        color: 'error' as const,
        icon: 'tabler-shield-x',
        badge: 'Tidak Terdaftar'
      }
    : isRevoked
      ? {
          title: 'Tanda Tangan Telah Dicabut',
          subtitle: 'Tanda tangan digital ini sudah dicabut dan tidak lagi sah untuk dokumen baru.',
          color: 'error' as const,
          icon: 'tabler-shield-off',
          badge: 'Dicabut'
        }
      : isActive
        ? {
            title: 'Tanda Tangan Digital Sah & Aktif',
            subtitle: 'Tercatat resmi pada sistem verifikasi tanda tangan elektronik DISKOP.',
            color: 'success' as const,
            icon: 'tabler-shield-check',
            badge: 'Sah & Aktif'
          }
        : {
            title: 'Tanda Tangan Digital Valid (Versi Historis)',
            subtitle: 'Tercatat sah sebagai versi terdahulu yang pernah digunakan penandatangan.',
            color: 'info' as const,
            icon: 'tabler-history',
            badge: 'Versi Historis'
          }

  return (
    <Box className='min-bs-screen bg-backgroundDefault py-8 px-4 sm:px-6'>
      <Box className='max-is-4xl mx-auto flex flex-col gap-5'>
        <Card>
          <CardContent className='flex flex-col md:flex-row md:items-center justify-between gap-4 p-5'>
            <div className='flex items-center gap-3'>
              <img
                src='/images/logos/logo-diskop.png'
                alt='Logo Instansi'
                className='w-11 h-11 object-contain shrink-0'
              />
              <div>
                <Typography variant='caption' color='text.secondary' className='font-semibold uppercase'>
                  {signature?.applicationName || 'PEMERINTAH KOTA BANJARBARU'}
                </Typography>
                <Typography variant='h6' className='font-bold leading-tight'>
                  {signature?.institutionName || 'DINAS KOPERASI DAN UMKM'}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Portal Verifikasi Tanda Tangan Digital
                </Typography>
              </div>
            </div>

            <form onSubmit={handleLookup} className='flex items-center gap-2 w-full md:w-auto'>
              <CustomTextField
                size='small'
                value={codeInput}
                onChange={e => setCodeInput(e.target.value)}
                placeholder='Masukkan ID Tanda Tangan...'
                className='flex-1 md:is-[250px]'
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position='start'>
                        <i className='tabler-signature text-lg text-textSecondary' />
                      </InputAdornment>
                    )
                  }
                }}
              />
              <Button type='submit' size='small' variant='contained'>
                Cek
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent className='p-5 sm:p-6'>
            <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
              <div className='flex items-start sm:items-center gap-3.5'>
                <CustomAvatar skin='light' variant='rounded' size={52} color={statusConfig.color}>
                  <i className={`${statusConfig.icon} text-[28px]`} />
                </CustomAvatar>
                <div>
                  <div className='flex items-center gap-2 flex-wrap mb-1'>
                    <Chip
                      size='small'
                      variant='tonal'
                      color={statusConfig.color}
                      label={statusConfig.badge}
                      sx={{ fontWeight: 700 }}
                    />
                    <Typography variant='caption' color='text.secondary' className='font-mono'>
                      Ref: {signature?.publicId || initialCode}
                    </Typography>
                  </div>
                  <Typography variant='h5' className='font-bold'>
                    {statusConfig.title}
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    {statusConfig.subtitle}
                  </Typography>
                </div>
              </div>
            </div>

            {isRevoked && signature?.revokedAt && (
              <Alert severity='error' className='mt-4'>
                Dicabut pada: <strong>{formatDateIndo(signature.revokedAt)}</strong>
              </Alert>
            )}

            {signature && (
              <>
                <Divider className='my-5' />

                <Grid container spacing={4}>
                  <Grid size={{ xs: 12, md: 7 }}>
                    <Typography variant='subtitle2' color='text.secondary' className='mb-2 font-semibold'>
                      IDENTITAS PENANDATANGAN
                    </Typography>
                    <div className='flex flex-col gap-3 rounded-lg border border-divider p-4'>
                      <div>
                        <Typography variant='caption' color='text.secondary'>
                          Nama Penandatangan
                        </Typography>
                        <Typography variant='body1' className='font-bold'>
                          {signature.signerName}
                        </Typography>
                      </div>

                      <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                        <div>
                          <Typography variant='caption' color='text.secondary' className='block'>
                            NIP / Identitas Pegawai
                          </Typography>
                          <Typography variant='body2' className='font-medium font-mono'>
                            {signature.signerNip || '—'}
                          </Typography>
                        </div>
                        <div>
                          <Typography variant='caption' color='text.secondary' className='block'>
                            Peran / Jabatan
                          </Typography>
                          <Typography variant='body2' className='font-medium'>
                            {signature.signerRole}
                          </Typography>
                        </div>
                        <div>
                          <Typography variant='caption' color='text.secondary' className='block'>
                            Versi Tanda Tangan
                          </Typography>
                          <Typography variant='body2' className='font-medium'>
                            Versi #{signature.version}
                          </Typography>
                        </div>
                        <div>
                          <Typography variant='caption' color='text.secondary' className='block'>
                            Dibuat Pada
                          </Typography>
                          <Typography variant='body2' className='font-medium'>
                            {formatDateIndo(signature.createdAt)}
                          </Typography>
                        </div>
                      </div>
                    </div>
                  </Grid>

                  <Grid size={{ xs: 12, md: 5 }}>
                    <Typography variant='subtitle2' color='text.secondary' className='mb-2 font-semibold'>
                      SPESIMEN TANDA TANGAN
                    </Typography>
                    <div className='flex min-h-[168px] flex-col items-center justify-center rounded-lg border border-divider bg-white p-4'>
                      {signature.imageUrl ? (
                        <img
                          src={signature.imageUrl}
                          alt={`Tanda tangan ${signature.signerName}`}
                          className='max-h-[110px] max-w-full object-contain'
                        />
                      ) : (
                        <Typography variant='body2' color='text.disabled'>
                          Pratinjau tidak tersedia
                        </Typography>
                      )}
                      <Typography variant='caption' color='text.secondary' className='mt-2 font-mono'>
                        ID: {signature.publicId}
                      </Typography>
                    </div>
                  </Grid>
                </Grid>
              </>
            )}
          </CardContent>
        </Card>
      </Box>
    </Box>
  )
}

export default VerifySignatureView
