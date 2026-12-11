'use client'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import type { ReportVerificationPayload } from '@/libs/report-qr'
import type { VerifiedSignaturePayload } from '@/services/signature.service'

type Props = {
  payload: ReportVerificationPayload | null
  signature: VerifiedSignaturePayload | null
}

const formatDateIndo = (value?: string | null) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const VerifyReportView = ({ payload, signature }: Props) => {
  const isRevoked = Boolean(signature?.revokedAt)
  const isSignatureMatched = Boolean(payload?.signaturePublicId && signature && !isRevoked)

  const statusConfig = !payload
    ? {
        title: 'Dokumen Laporan Tidak Valid',
        subtitle: 'Payload QR laporan tidak dapat diverifikasi atau rusak.',
        color: 'error' as const,
        icon: 'tabler-file-x',
        badge: 'Tidak Valid'
      }
    : isRevoked
      ? {
          title: 'Tanda Tangan Dokumen Telah Dicabut',
          subtitle: 'Dokumen diterbitkan dengan tanda tangan yang kini berstatus dicabut.',
          color: 'error' as const,
          icon: 'tabler-shield-off',
          badge: 'Dicabut'
        }
      : {
          title: 'Dokumen Laporan Resmi Terverifikasi',
          subtitle: 'Metadata laporan dan pengesahan elektronik terkonfirmasi oleh portal DISKOP.',
          color: 'success' as const,
          icon: 'tabler-file-check',
          badge: isSignatureMatched ? 'TTD Elektronik Terverifikasi' : 'Laporan Terverifikasi'
        }

  return (
    <Box className='min-bs-screen bg-backgroundDefault py-8 px-4 sm:px-6'>
      <Box className='max-is-4xl mx-auto flex flex-col gap-5'>
        <Card>
          <CardContent className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5'>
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
                  Portal Verifikasi Dokumen Laporan Resmi
                </Typography>
              </div>
            </div>

            {signature?.publicId && (
              <Button
                component={Link}
                href={`/verify/signature/${encodeURIComponent(signature.publicId)}`}
                size='small'
                variant='tonal'
                startIcon={<i className='tabler-signature' />}
              >
                Detail TTD Digital
              </Button>
            )}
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
                  {payload?.docNumber && (
                    <Typography variant='caption' color='text.secondary' className='font-mono'>
                      No: {payload.docNumber}
                    </Typography>
                  )}
                </div>
                <Typography variant='h5' className='font-bold'>
                  {statusConfig.title}
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {statusConfig.subtitle}
                </Typography>
              </div>
            </div>

            {payload && !signature && payload.signaturePublicId && (
              <Alert severity='warning' className='mt-4'>
                Referensi tanda tangan digital ({payload.signaturePublicId}) tidak ditemukan di database saat ini.
              </Alert>
            )}

            {payload && (
              <>
                <Divider className='my-5' />

                <Grid container spacing={4}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Typography variant='subtitle2' color='text.secondary' className='mb-2 font-semibold'>
                      METADATA DOKUMEN LAPORAN
                    </Typography>
                    <div className='flex flex-col gap-3 rounded-lg border border-divider p-4'>
                      <div>
                        <Typography variant='caption' color='text.secondary'>
                          Nomor Dokumen
                        </Typography>
                        <Typography variant='body1' className='font-bold font-mono'>
                          {payload.docNumber}
                        </Typography>
                      </div>
                      <div className='grid grid-cols-2 gap-3'>
                        <div>
                          <Typography variant='caption' color='text.secondary' className='block'>
                            Jenis Laporan
                          </Typography>
                          <Typography variant='body2' className='font-medium'>
                            {payload.reportType}
                          </Typography>
                        </div>
                        <div>
                          <Typography variant='caption' color='text.secondary' className='block'>
                            Total Baris Data
                          </Typography>
                          <Typography variant='body2' className='font-medium'>
                            {payload.totalRows} data
                          </Typography>
                        </div>
                      </div>
                      <div>
                        <Typography variant='caption' color='text.secondary' className='block'>
                          Waktu Cetak
                        </Typography>
                        <Typography variant='body2' className='font-medium'>
                          {formatDateIndo(payload.generatedAt)}
                        </Typography>
                      </div>
                      <div>
                        <Typography variant='caption' color='text.secondary' className='block'>
                          Ringkasan Filter
                        </Typography>
                        <Typography variant='body2' className='font-medium'>
                          {payload.filterSummary || '-'}
                        </Typography>
                      </div>
                    </div>
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <Typography variant='subtitle2' color='text.secondary' className='mb-2 font-semibold'>
                      PENGESAHAN PENANDATANGAN
                    </Typography>
                    <div className='flex flex-col gap-3 rounded-lg border border-divider p-4'>
                      <div>
                        <Typography variant='caption' color='text.secondary'>
                          Nama Penandatangan
                        </Typography>
                        <Typography variant='body1' className='font-bold'>
                          {signature?.signerName || payload.signerName || '-'}
                        </Typography>
                      </div>
                      <div>
                        <Typography variant='caption' color='text.secondary' className='block'>
                          NIP
                        </Typography>
                        <Typography variant='body2' className='font-medium font-mono'>
                          {signature?.signerNip || payload.signerNip || '—'}
                        </Typography>
                      </div>
                      {signature?.imageUrl && (
                        <div className='mt-1 flex h-[88px] items-center justify-center rounded-md border border-divider bg-white p-2'>
                          <img
                            src={signature.imageUrl}
                            alt={`Tanda tangan ${signature.signerName}`}
                            className='max-h-full max-w-full object-contain'
                          />
                        </div>
                      )}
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

export default VerifyReportView
