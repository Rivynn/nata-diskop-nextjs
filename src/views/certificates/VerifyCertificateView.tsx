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
import type { VerifiedCertificatePayload } from '@/services/certificates/certificateVerify.service'

type Props = {
  initialCode: string
  certificate: VerifiedCertificatePayload | null
}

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

const VerifyCertificateView = ({ initialCode, certificate }: Props) => {
  const [codeInput, setCodeInput] = useState(initialCode)

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = codeInput.trim()
    if (!clean) return
    window.location.href = `/verify/certificate/${encodeURIComponent(clean)}`
  }

  const isIssued = certificate?.status === 'ISSUED'
  const isRevoked = certificate?.status === 'REVOKED'

  const statusConfig = !certificate
    ? {
      title: 'Sertifikat Tidak Ditemukan',
      subtitle: 'Kode atau ID sertifikat tidak terdaftar pada sistem verifikasi.',
      color: 'error' as const,
      icon: 'tabler-shield-x',
      badge: 'Tidak Terdaftar'
    }
    : isIssued
      ? {
        title: 'Sertifikat Asli & Terverifikasi',
        subtitle: 'Dokumen resmi telah diterbitkan dan tercatat sah pada sistem.',
        color: 'success' as const,
        icon: 'tabler-shield-check',
        badge: 'Valid / Terbit'
      }
      : isRevoked
        ? {
          title: 'Sertifikat Telah Dicabut',
          subtitle: 'Sertifikat ini dinyatakan tidak berlaku lagi oleh penerbit.',
          color: 'error' as const,
          icon: 'tabler-shield-off',
          badge: 'Dicabut'
        }
        : {
          title: 'Sertifikat Masih Berstatus Draft',
          subtitle: 'Sertifikat belum resmi diterbitkan untuk penggunaan publik.',
          color: 'warning' as const,
          icon: 'tabler-clock-hour-4',
          badge: 'Draft'
        }

  return (
    <Box className='min-bs-screen bg-backgroundDefault py-8 px-4 sm:px-6'>
      <Box className='max-is-4xl mx-auto flex flex-col gap-5'>
        {/* Header Instansi + Pencarian Kode */}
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
                  {certificate?.applicationName || 'PEMERINTAH KOTA BANJARBARU'}
                </Typography>
                <Typography variant='h6' className='font-bold leading-tight'>
                  {certificate?.institutionName || 'DINAS KOPERASI DAN UMKM'}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Portal Verifikasi Keaslian Sertifikat Digital
                </Typography>
              </div>
            </div>

            <form onSubmit={handleLookup} className='flex items-center gap-2 w-full md:w-auto'>
              <CustomTextField
                size='small'
                value={codeInput}
                onChange={e => setCodeInput(e.target.value)}
                placeholder='Masukkan ID / Nomor Sertifikat...'
                className='flex-1 md:is-[250px]'
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position='start'>
                        <i className='tabler-qrcode text-lg text-textSecondary' />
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

        {/* Banner Status Verifikasi */}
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
                      ID: {certificate?.publicId || initialCode}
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

              {certificate?.printUrl && (
                <Button
                  component='a'
                  href={certificate.printUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  variant='contained'
                  color='success'
                  startIcon={<i className='tabler-printer' />}
                  className='self-start sm:self-center shrink-0'
                >
                  Cetak / Unduh PDF
                </Button>
              )}
            </div>

            {isRevoked && certificate?.revokedReason && (
              <Alert severity='error' className='mt-4'>
                <strong>Alasan Pencabutan:</strong> {certificate.revokedReason}
                {certificate.revokedAt ? ` (${formatDateIndo(certificate.revokedAt)})` : ''}
              </Alert>
            )}

            {certificate && (
              <>
                <Divider className='my-5' />

                <Grid container spacing={4}>
                  {/* Informasi Penerima */}
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Typography variant='subtitle2' color='text.secondary' className='mb-2 font-semibold'>
                      DATA PENERIMA SERTIFIKAT
                    </Typography>
                    <div className='flex flex-col gap-2 rounded-lg border border-divider p-4'>
                      <div>
                        <Typography variant='caption' color='text.secondary'>
                          Nama Lengkap
                        </Typography>
                        <Typography variant='body1' className='font-bold'>
                          {certificate.participant.fullName}
                        </Typography>
                      </div>
                      <div className='flex items-center justify-between gap-2 pt-1'>
                        <div>
                          <Typography variant='caption' color='text.secondary' className='block'>
                            ID Peserta
                          </Typography>
                          <Typography variant='body2' className='font-medium'>
                            {certificate.participant.participantCode}
                          </Typography>
                        </div>
                        <div className='text-right'>
                          <Typography variant='caption' color='text.secondary' className='block'>
                            Instansi / Unit
                          </Typography>
                          <Typography variant='body2' className='font-medium'>
                            {certificate.participant.institution || 'Peserta Umum'}
                          </Typography>
                        </div>
                      </div>
                    </div>
                  </Grid>

                  {/* Informasi Penerbitan */}
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Typography variant='subtitle2' color='text.secondary' className='mb-2 font-semibold'>
                      INFORMASI SERTIFIKAT
                    </Typography>
                    <div className='flex flex-col gap-2 rounded-lg border border-divider p-4'>
                      <div>
                        <Typography variant='caption' color='text.secondary'>
                          Nomor Sertifikat
                        </Typography>
                        <Typography variant='body2' className='font-mono font-semibold'>
                          {certificate.certificateNumber}
                        </Typography>
                      </div>
                      <div className='flex items-center justify-between gap-2 pt-1'>
                        <div>
                          <Typography variant='caption' color='text.secondary' className='block'>
                            Tanggal Terbit
                          </Typography>
                          <Typography variant='body2' className='font-medium'>
                            {formatDateIndo(certificate.issuedAt)}
                          </Typography>
                        </div>
                        <div className='text-right'>
                          <Typography variant='caption' color='text.secondary' className='block'>
                            Pejabat Penandatangan
                          </Typography>
                          <Typography variant='body2' className='font-medium'>
                            {certificate.issuedBy?.fullName || 'Pejabat Berwenang'}
                          </Typography>
                        </div>
                      </div>
                    </div>
                  </Grid>

                  {/* Informasi Pelatihan */}
                  <Grid size={{ xs: 12 }}>
                    <Typography variant='subtitle2' color='text.secondary' className='mb-2 font-semibold'>
                      PROGRAM PELATIHAN
                    </Typography>
                    <div className='rounded-lg border border-divider p-4 flex flex-col gap-2.5'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <Chip size='small' variant='outlined' label={certificate.training.code} />
                        {certificate.training.batchLabel && (
                          <Chip size='small' variant='outlined' label={certificate.training.batchLabel} />
                        )}
                        {certificate.training.categoryName && (
                          <Chip size='small' variant='tonal' color='primary' label={certificate.training.categoryName} />
                        )}
                        <Chip size='small' variant='outlined' label={certificate.training.method} />
                        <Chip size='small' variant='outlined' label={certificate.training.level} />
                      </div>

                      <Typography variant='h6' className='font-bold'>
                        {certificate.training.title}
                      </Typography>

                      <div className='flex flex-wrap items-center justify-between gap-3 pt-1'>
                        <Typography variant='body2' color='text.secondary'>
                          Periode: <strong>{formatDateIndo(certificate.training.startDate)}</strong> s.d.{' '}
                          <strong>{formatDateIndo(certificate.training.endDate)}</strong>
                        </Typography>

                        {certificate.assessment?.finalScore !== null &&
                          certificate.assessment?.finalScore !== undefined && (
                            <Typography variant='body2'>
                              Nilai Akhir:{' '}
                              <strong>
                                {certificate.assessment.finalScore}
                                {certificate.assessment.gradeLabel
                                  ? ` (${certificate.assessment.gradeLabel})`
                                  : ''}
                              </strong>
                            </Typography>
                          )}
                      </div>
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

export default VerifyCertificateView
