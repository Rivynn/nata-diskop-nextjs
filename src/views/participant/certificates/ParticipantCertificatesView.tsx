'use client'

import { useMemo, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import { useParticipantCertificates } from '@/hooks/participant/useParticipantCertificates'
import type { ParticipantCertificateItem } from '@/services/participant/participantCertificate.service'

const formatDateIndo = (value?: string | null) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

const getCertStatusMeta = (status: ParticipantCertificateItem['status']) => {
  switch (status) {
    case 'ISSUED':
      return { label: 'Terbit', color: 'success' as const, icon: 'tabler-circle-check' }
    case 'REVOKED':
      return { label: 'Dicabut', color: 'error' as const, icon: 'tabler-circle-x' }
    case 'DRAFT':
    default:
      return { label: 'Draft', color: 'warning' as const, icon: 'tabler-clock-hour-4' }
  }
}

const ParticipantCertificatesView = () => {
  const { certificates, loading, error, refetch } = useParticipantCertificates()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ISSUED' | 'DRAFT' | 'REVOKED'>('ALL')

  const stats = useMemo(() => {
    return {
      total: certificates.length,
      issued: certificates.filter(c => c.status === 'ISSUED').length,
      draft: certificates.filter(c => c.status === 'DRAFT').length,
      revoked: certificates.filter(c => c.status === 'REVOKED').length
    }
  }, [certificates])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return certificates.filter(c => {
      const matchStatus = statusFilter === 'ALL' || c.status === statusFilter
      const matchQuery =
        !q ||
        c.certificateNumber.toLowerCase().includes(q) ||
        c.trainingTitle.toLowerCase().includes(q) ||
        c.trainingCode.toLowerCase().includes(q) ||
        (c.categoryName ?? '').toLowerCase().includes(q)

      return matchStatus && matchQuery
    })
  }, [certificates, search, statusFilter])

  return (
    <Grid container spacing={5}>
      {error && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            action={
              <Tooltip title='Muat Ulang'>
                <IconButton color='inherit' size='small' onClick={refetch}>
                  <i className='tabler-refresh' />
                </IconButton>
              </Tooltip>
            }
          >
            {error}
          </Alert>
        </Grid>
      )}

      {/* Ringkasan Sertifikat */}
      <Grid size={{ xs: 6, md: 3 }}>
        <Card>
          <CardContent className='flex items-center justify-between py-4 px-5'>
            <div>
              <Typography variant='caption' color='text.secondary'>
                Total Sertifikat
              </Typography>
              <Typography variant='h5' className='font-bold'>
                {stats.total}
              </Typography>
            </div>
            <CustomAvatar skin='light' variant='rounded' size={38} color='primary'>
              <i className='tabler-certificate text-[20px]' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 6, md: 3 }}>
        <Card>
          <CardContent className='flex items-center justify-between py-4 px-5'>
            <div>
              <Typography variant='caption' color='text.secondary'>
                Sudah Terbit
              </Typography>
              <Typography variant='h5' className='font-bold'>
                {stats.issued}
              </Typography>
            </div>
            <CustomAvatar skin='light' variant='rounded' size={38} color='success'>
              <i className='tabler-circle-check text-[20px]' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 6, md: 3 }}>
        <Card>
          <CardContent className='flex items-center justify-between py-4 px-5'>
            <div>
              <Typography variant='caption' color='text.secondary'>
                Dalam Proses (Draft)
              </Typography>
              <Typography variant='h5' className='font-bold'>
                {stats.draft}
              </Typography>
            </div>
            <CustomAvatar skin='light' variant='rounded' size={38} color='warning'>
              <i className='tabler-clock-hour-4 text-[20px]' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 6, md: 3 }}>
        <Card>
          <CardContent className='flex items-center justify-between py-4 px-5'>
            <div>
              <Typography variant='caption' color='text.secondary'>
                Dicabut
              </Typography>
              <Typography variant='h5' className='font-bold'>
                {stats.revoked}
              </Typography>
            </div>
            <CustomAvatar skin='light' variant='rounded' size={38} color='error'>
              <i className='tabler-circle-x text-[20px]' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      {/* Filter & Daftar Sertifikat */}
      <Grid size={{ xs: 12 }}>
        <Card>
          <CardContent className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 px-5'>
            <div>
              <Typography variant='h6' className='font-semibold'>
                Sertifikat Pelatihan Saya
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                Cetak atau simpan sertifikat resmi yang telah diterbitkan
              </Typography>
            </div>

            <div className='flex flex-wrap items-center gap-2.5'>
              <CustomTextField
                select
                size='small'
                value={statusFilter}
                onChange={e =>
                  setStatusFilter(e.target.value as 'ALL' | 'ISSUED' | 'DRAFT' | 'REVOKED')
                }
                className='min-is-[150px]'
              >
                <MenuItem value='ALL'>Semua Status</MenuItem>
                <MenuItem value='ISSUED'>Terbit</MenuItem>
                <MenuItem value='DRAFT'>Draft</MenuItem>
                <MenuItem value='REVOKED'>Dicabut</MenuItem>
              </CustomTextField>

              <CustomTextField
                size='small'
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder='Cari nomor atau pelatihan...'
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position='start'>
                        <i className='tabler-search text-lg text-textSecondary' />
                      </InputAdornment>
                    )
                  }
                }}
              />

              <Tooltip title='Muat Ulang'>
                <span>
                  <IconButton size='small' color='primary' onClick={refetch} disabled={loading}>
                    <i className='tabler-refresh' />
                  </IconButton>
                </span>
              </Tooltip>
            </div>
          </CardContent>

          <Divider />

          <CardContent className='p-5'>
            {loading ? (
              <Box className='flex justify-center py-12'>
                <CircularProgress size={28} />
              </Box>
            ) : filtered.length === 0 ? (
              <Box className='flex flex-col items-center text-center py-12 gap-2.5'>
                <CustomAvatar skin='light' variant='rounded' size={48} color='primary'>
                  <i className='tabler-certificate-off text-[24px]' />
                </CustomAvatar>
                <Typography variant='subtitle1' className='font-semibold'>
                  Belum Ada Sertifikat
                </Typography>
                <Typography variant='body2' color='text.secondary' className='max-is-md'>
                  Sertifikat akan tersedia setelah pelatihan selesai dan diterbitkan oleh penyelenggara.
                </Typography>
                <Button
                  component={Link}
                  href='/participant/history'
                  size='small'
                  variant='contained'
                  startIcon={<i className='tabler-history' />}
                >
                  Lihat Riwayat Pelatihan
                </Button>
              </Box>
            ) : (
              <Grid container spacing={4}>
                {filtered.map(cert => {
                  const meta = getCertStatusMeta(cert.status)
                  const isIssued = cert.status === 'ISSUED'

                  return (
                    <Grid key={cert.id} size={{ xs: 12, md: 6 }}>
                      <Card variant='outlined' className='h-full flex flex-col justify-between'>
                        <CardContent className='flex flex-col gap-3'>
                          <div className='flex items-start justify-between gap-2'>
                            <div className='flex items-center gap-2.5 min-w-0'>
                              <CustomAvatar skin='light' variant='rounded' size={40} color={meta.color}>
                                <i className='tabler-award text-[22px]' />
                              </CustomAvatar>
                              <div className='min-w-0'>
                                <Typography
                                  variant='caption'
                                  color='text.secondary'
                                  className='font-mono font-medium block truncate'
                                >
                                  {cert.certificateNumber}
                                </Typography>
                                <Typography variant='subtitle1' className='font-semibold leading-snug'>
                                  {cert.trainingTitle}
                                </Typography>
                              </div>
                            </div>

                            <Chip
                              size='small'
                              variant='tonal'
                              color={meta.color}
                              icon={<i className={`${meta.icon} text-[14px]`} />}
                              label={meta.label}
                              sx={{ fontWeight: 600 }}
                            />
                          </div>

                          <div className='flex flex-wrap items-center gap-2 text-xs'>
                            <Chip size='small' variant='outlined' label={cert.trainingCode} />
                            {cert.batchLabel && (
                              <Chip size='small' variant='outlined' label={cert.batchLabel} />
                            )}
                            {cert.categoryName && (
                              <Chip size='small' variant='outlined' label={cert.categoryName} />
                            )}
                            {cert.finalScore !== null && (
                              <Chip
                                size='small'
                                variant='tonal'
                                color='primary'
                                label={`Nilai: ${cert.finalScore}${cert.gradeLabel ? ` (${cert.gradeLabel})` : ''}`}
                              />
                            )}
                          </div>

                          <div className='flex flex-col gap-1 pt-1'>
                            <Typography variant='caption' color='text.secondary'>
                              Tanggal Terbit: <strong>{formatDateIndo(cert.issuedAt)}</strong>
                            </Typography>
                            {cert.issuedByName && (
                              <Typography variant='caption' color='text.secondary'>
                                Diterbitkan oleh: {cert.issuedByName}
                              </Typography>
                            )}
                            {cert.status === 'REVOKED' && cert.revokedReason && (
                              <Typography variant='caption' color='error.main'>
                                Alasan dicabut: {cert.revokedReason}
                              </Typography>
                            )}
                          </div>
                        </CardContent>

                        <Divider />

                        <div className='flex items-center justify-between gap-2 px-5 py-3'>
                          {isIssued ? (
                            <Button
                              component='a'
                              href={cert.printUrl}
                              target='_blank'
                              rel='noopener noreferrer'
                              size='small'
                              variant='contained'
                              color='success'
                              startIcon={<i className='tabler-printer' />}
                            >
                              Cetak / Unduh PDF
                            </Button>
                          ) : (
                            <Button
                              size='small'
                              variant='tonal'
                              color='secondary'
                              disabled
                              startIcon={<i className='tabler-clock' />}
                            >
                              {cert.status === 'DRAFT' ? 'Menunggu Terbit' : 'Tidak Berlaku'}
                            </Button>
                          )}

                          <div className='flex items-center gap-1'>
                            {isIssued && (
                              <Tooltip title='Halaman Verifikasi'>
                                <IconButton
                                  component={Link}
                                  href={cert.verifyUrl}
                                  target='_blank'
                                  size='small'
                                  color='info'
                                >
                                  <i className='tabler-qrcode text-[18px]' />
                                </IconButton>
                              </Tooltip>
                            )}

                            <Tooltip title='Buka Kelas Pelatihan'>
                              <IconButton
                                component={Link}
                                href={`/participant/trainings/${cert.trainingId}/learning`}
                                size='small'
                                color='secondary'
                              >
                                <i className='tabler-door-enter text-[18px]' />
                              </IconButton>
                            </Tooltip>
                          </div>
                        </div>
                      </Card>
                    </Grid>
                  )
                })}
              </Grid>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default ParticipantCertificatesView
