'use client'

import { useMemo } from 'react'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import LinearProgress from '@mui/material/LinearProgress'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import type { UseParticipantProfileFormReturn } from '@/hooks/participant/useParticipantProfileForm'

type Props = {
  form: UseParticipantProfileFormReturn
}

const getVerificationMeta = (status: 'PENDING' | 'VERIFIED' | 'REJECTED') => {
  switch (status) {
    case 'VERIFIED':
      return {
        label: 'Terverifikasi',
        color: 'success' as const,
        icon: 'tabler-shield-check',
        description: 'Biodata peserta telah diverifikasi oleh administrator.'
      }
    case 'REJECTED':
      return {
        label: 'Perlu Perbaikan',
        color: 'error' as const,
        icon: 'tabler-alert-triangle',
        description: 'Terdapat catatan perbaikan pada data atau dokumen peserta.'
      }
    default:
      return {
        label: 'Menunggu Verifikasi',
        color: 'warning' as const,
        icon: 'tabler-clock',
        description: 'Lengkapi seluruh biodata agar dapat segera diverifikasi admin.'
      }
  }
}

const ParticipantStatusCard = ({ form }: Props) => {
  const { values, documents } = form

  const statusMeta = getVerificationMeta(values.verificationStatus)

  const checklist = useMemo(
    () => [
      {
        label: 'Identitas Pribadi (Nama, NIK, TTL)',
        done: Boolean(values.fullName.trim() && values.nik && values.birthPlace && values.birthDate)
      },
      {
        label: 'Domisili Wilayah Bertahap & Alamat',
        done: Boolean(
          values.province &&
          values.regency &&
          values.district &&
          values.village &&
          values.address.trim()
        )
      },
      {
        label: 'Pendidikan & Pekerjaan / Usaha',
        done: Boolean(values.education && (values.occupation || values.businessName))
      },
      {
        label: 'Minat & Tujuan Pelatihan',
        done: Boolean(values.interest.trim() && values.purpose.trim())
      },
      {
        label: 'Dokumen Identitas (KTP)',
        done: Boolean(documents.ktp)
      }
    ],
    [documents.ktp, values]
  )

  const completedCount = checklist.filter(item => item.done).length
  const progressPercent = Math.round((completedCount / checklist.length) * 100)

  return (
    <Card>
      <CardHeader
        avatar={
          <CustomAvatar variant='rounded' skin='light' color={statusMeta.color}>
            <i className={`${statusMeta.icon} text-xl`} />
          </CustomAvatar>
        }
        title='Status & Kelengkapan'
        subheader='Ringkasan verifikasi akun peserta.'
      />

      <CardContent className='flex flex-col gap-4'>
        {/* Status Verifikasi */}
        <Box className='p-3.5 rounded-lg border bg-actionHover/40 flex flex-col gap-2'>
          <div className='flex items-center justify-between gap-2'>
            <Typography variant='body2' className='font-semibold'>
              Status Verifikasi
            </Typography>
            <Chip
              size='small'
              variant='tonal'
              color={statusMeta.color}
              icon={<i className={statusMeta.icon} />}
              label={statusMeta.label}
            />
          </div>

          <Typography variant='caption' color='text.secondary'>
            {statusMeta.description}
          </Typography>

          {values.participantCode && (
            <div className='flex items-center justify-between pt-1'>
              <Typography variant='caption' color='text.secondary'>
                ID Peserta
              </Typography>
              <Typography variant='caption' className='font-semibold'>
                {values.participantCode}
              </Typography>
            </div>
          )}
        </Box>

        {values.verificationNotes && (
          <Alert severity={values.verificationStatus === 'REJECTED' ? 'error' : 'info'}>
            <Typography variant='caption' className='font-semibold block'>
              Catatan Admin:
            </Typography>
            <Typography variant='caption'>{values.verificationNotes}</Typography>
          </Alert>
        )}

        <Divider />

        {/* Progress Kelengkapan */}
        <div>
          <div className='flex items-center justify-between mbe-1.5'>
            <Typography variant='body2' className='font-medium'>
              Kelengkapan Biodata
            </Typography>
            <Typography variant='body2' color='primary.main' className='font-semibold'>
              {progressPercent}%
            </Typography>
          </div>

          <LinearProgress
            variant='determinate'
            value={progressPercent}
            color={progressPercent === 100 ? 'success' : 'primary'}
            className='bs-2 rounded-full'
          />

          <Typography variant='caption' color='text.secondary' className='block mt-1.5'>
            {completedCount} dari {checklist.length} bagian utama telah terisi.
          </Typography>
        </div>

        {/* Checklist */}
        <div className='flex flex-col gap-2'>
          {checklist.map(item => (
            <div key={item.label} className='flex items-center gap-2.5'>
              <i
                className={
                  item.done
                    ? 'tabler-circle-check text-success text-lg shrink-0'
                    : 'tabler-circle text-textDisabled text-lg shrink-0'
                }
              />
              <Typography
                variant='caption'
                color={item.done ? 'text.primary' : 'text.secondary'}
                className={item.done ? 'font-medium' : undefined}
              >
                {item.label}
              </Typography>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export default ParticipantStatusCard
