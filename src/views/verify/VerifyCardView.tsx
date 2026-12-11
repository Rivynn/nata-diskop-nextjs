'use client'

import { useState } from 'react'

import Avatar from '@mui/material/Avatar'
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
import type { VerifiedCardPayload } from '@/services/verify/card-verify.service'

type Props = {
  initialCode: string
  card: VerifiedCardPayload | null
}

const formatDateIndo = (value?: string | null) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

const VerifyCardView = ({ initialCode, card }: Props) => {
  const [codeInput, setCodeInput] = useState(initialCode)

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = codeInput.trim()
    if (!clean) return
    window.location.href = `/verify/card/${encodeURIComponent(clean)}`
  }

  const statusConfig = !card
    ? {
        title: 'Kartu Tidak Ditemukan',
        subtitle: 'Kode kartu atau ID tidak terdaftar pada sistem DISKOP.',
        color: 'error' as const,
        icon: 'tabler-id-off',
        badge: 'Tidak Terdaftar'
      }
    : card.isActive
      ? {
          title:
            card.cardType === 'TRAINER'
              ? 'Kartu Pelatih Resmi & Aktif'
              : 'Kartu Peserta Terdaftar & Aktif',
          subtitle: 'Identitas resmi terkonfirmasi pada portal pelatihan DISKOP.',
          color: 'success' as const,
          icon: 'tabler-shield-check',
          badge: card.statusLabel
        }
      : {
          title: 'Kartu Tidak Aktif',
          subtitle: 'Status keanggotaan kartu saat ini nonaktif.',
          color: 'warning' as const,
          icon: 'tabler-alert-triangle',
          badge: card.statusLabel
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
                  {card?.applicationName || 'PEMERINTAH KOTA BANJARBARU'}
                </Typography>
                <Typography variant='h6' className='font-bold leading-tight'>
                  {card?.institutionName || 'DINAS KOPERASI DAN UMKM'}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Portal Verifikasi Kartu Kepesertaan &amp; Penugasan Pelatih
                </Typography>
              </div>
            </div>

            <form onSubmit={handleLookup} className='flex items-center gap-2 w-full md:w-auto'>
              <CustomTextField
                size='small'
                value={codeInput}
                onChange={e => setCodeInput(e.target.value)}
                placeholder='Masukkan Kode Kartu / ID...'
                className='flex-1 md:is-[240px]'
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position='start'>
                        <i className='tabler-id text-lg text-textSecondary' />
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
                  {card && (
                    <Chip
                      size='small'
                      variant='outlined'
                      color='primary'
                      label={card.cardType === 'TRAINER' ? 'Pelatih' : 'Peserta'}
                    />
                  )}
                  <Typography variant='caption' color='text.secondary' className='font-mono'>
                    Kode: {card?.code || initialCode}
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

            {card && (
              <>
                <Divider className='my-5' />

                <Grid container spacing={4}>
                  <Grid size={{ xs: 12, md: 5 }}>
                    <Typography variant='subtitle2' color='text.secondary' className='mb-2 font-semibold'>
                      IDENTITAS PEMEGANG KARTU
                    </Typography>
                    <div className='flex items-center gap-4 rounded-lg border border-divider p-4'>
                      <Avatar
                        src={card.avatarUrl || '/images/avatars/default.png'}
                        alt={card.fullName}
                        sx={{ width: 64, height: 64 }}
                      >
                        {card.fullName.charAt(0)}
                      </Avatar>
                      <div className='min-w-0'>
                        <Typography variant='h6' className='font-bold leading-snug'>
                          {card.fullName}
                        </Typography>
                        <Typography variant='body2' color='primary' className='font-medium'>
                          {card.roleTitle}
                        </Typography>
                        <Typography variant='caption' color='text.secondary' className='block mt-0.5'>
                          {card.institution || card.specialization || 'Peserta / Mitra DISKOP'}
                        </Typography>
                        <Typography variant='caption' color='text.disabled' className='block font-mono mt-1'>
                          ID: {card.code}
                        </Typography>
                      </div>
                    </div>
                  </Grid>

                  <Grid size={{ xs: 12, md: 7 }}>
                    <Typography variant='subtitle2' color='text.secondary' className='mb-2 font-semibold'>
                      {card.cardType === 'TRAINER'
                        ? 'PENUGASAN PELATIHAN'
                        : 'RIWAYAT PELATIHAN TERDAFTAR'}
                    </Typography>
                    {card.trainings.length === 0 ? (
                      <div className='rounded-lg border border-dashed border-divider p-4 text-center'>
                        <Typography variant='body2' color='text.secondary'>
                          Belum ada penugasan atau keikutsertaan pelatihan tercatat.
                        </Typography>
                      </div>
                    ) : (
                      <div className='flex flex-col gap-2.5'>
                        {card.trainings.map(item => {
                          const isHighlighted =
                            Boolean(card.selectedTrainingCode) &&
                            item.code.toLowerCase() === card.selectedTrainingCode?.toLowerCase()

                          return (
                            <div
                              key={item.id}
                              className={`rounded-lg border p-3.5 ${
                                isHighlighted ? 'border-primary bg-primary/5' : 'border-divider'
                              }`}
                            >
                              <div className='flex flex-wrap items-center justify-between gap-2'>
                                <div className='flex items-center gap-2 flex-wrap'>
                                  <Chip size='small' variant='outlined' label={item.code} />
                                  {item.batchLabel && (
                                    <Chip size='small' variant='outlined' label={item.batchLabel} />
                                  )}
                                  {isHighlighted && (
                                    <Chip size='small' color='primary' label='Program Kartu Ini' />
                                  )}
                                </div>
                                <Chip size='small' variant='tonal' color='info' label={item.status} />
                              </div>
                              <Typography variant='subtitle2' className='font-semibold mt-1.5'>
                                {item.title}
                              </Typography>
                              <Typography variant='caption' color='text.secondary'>
                                {formatDateIndo(item.startDate)} – {formatDateIndo(item.endDate)} •{' '}
                                {item.method}
                              </Typography>
                            </div>
                          )
                        })}
                      </div>
                    )}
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

export default VerifyCardView
