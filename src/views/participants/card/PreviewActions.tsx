'use client'

import Link from 'next/link'

import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type { ThemeColor } from '@core/types'

import type { CardTrainingOption } from './Preview'

type PreviewActionsProps = {
  participantId?: string
  participantUserId?: string
  backBasePath?: string
  verificationStatus?: 'PENDING' | 'VERIFIED' | 'REJECTED'
  trainingOptions?: CardTrainingOption[]
  selectedTrainingId?: string
  onChangeTraining?: (trainingId: string) => void
  downloading?: boolean
  onPrint: () => void
  onDownload: () => void
}

const statusMetaMap: Record<
  'PENDING' | 'VERIFIED' | 'REJECTED',
  { label: string; color: ThemeColor }
> = {
  VERIFIED: { label: 'Terverifikasi', color: 'success' },
  PENDING: { label: 'Pending', color: 'warning' },
  REJECTED: { label: 'Ditolak', color: 'error' }
}

const PreviewActions = ({
  participantId,
  participantUserId,
  backBasePath = '/admin/participants',
  verificationStatus = 'PENDING',
  trainingOptions = [],
  selectedTrainingId = '',
  onChangeTraining,
  downloading = false,
  onPrint,
  onDownload
}: PreviewActionsProps) => {
  const statusMeta = statusMetaMap[verificationStatus]

  return (
    <Card className='noPrint'>
      <CardContent className='flex flex-col gap-4'>
        {/* Status */}
        <div className='flex items-center justify-between gap-3'>
          <div className='flex items-center gap-3 min-is-0'>
            <div className='flex items-center justify-center bs-10 is-10 rounded bg-primary/10 shrink-0'>
              <i className='tabler-id text-[20px] text-primary' />
            </div>

            <div className='min-is-0'>
              <Typography className='font-medium'>Kartu Peserta</Typography>
              <Typography variant='caption' color='text.secondary' className='block truncate'>
                {participantId ? `#${participantId}` : 'Peserta'}
              </Typography>
            </div>
          </div>

          <Chip
            size='small'
            color={statusMeta.color}
            variant='tonal'
            label={statusMeta.label}
          />
        </div>

        <Divider />

        {trainingOptions.length > 0 && (
          <>
            <CustomTextField
              select
              fullWidth
              label='Pelatihan pada Kartu'
              value={selectedTrainingId}
              onChange={e => onChangeTraining?.(e.target.value)}
            >
              {trainingOptions.map(item => (
                <MenuItem key={item.id} value={item.id}>
                  {item.title}
                </MenuItem>
              ))}
            </CustomTextField>
            <Divider />
          </>
        )}

        {/* Download */}
        <Button
          fullWidth
          variant='contained'
          disabled={downloading}
          startIcon={<i className='tabler-download' />}
          onClick={onDownload}
        >
          {downloading ? 'Menyiapkan Gambar...' : 'Download PNG'}
        </Button>

        {/* Print */}
        <Button
          fullWidth
          color='secondary'
          variant='tonal'
          startIcon={<i className='tabler-printer' />}
          onClick={onPrint}
        >
          Cetak Kartu
        </Button>

        {participantUserId && (
          <Button
            fullWidth
            component={Link}
            href={`${backBasePath}/${participantUserId}`}
            color='info'
            variant='outlined'
            startIcon={<i className='tabler-user-scan' />}
          >
            Lihat Detail Profil
          </Button>
        )}

        <Divider />

        {/* Information */}
        <div className='flex flex-col gap-3'>
          <Typography
            variant='caption'
            color='text.disabled'
            className='uppercase font-semibold'
          >
            Informasi
          </Typography>

          <div className='flex items-start gap-3'>
            <i className='tabler-id text-[18px] text-textSecondary' />
            <div>
              <Typography variant='body2'>Identitas Peserta</Typography>
              <Typography variant='caption' color='text.secondary'>
                Data tersinkron langsung dari profil dan kepesertaan pelatihan aktif.
              </Typography>
            </div>
          </div>

          <div className='flex items-start gap-3'>
            <i className='tabler-qrcode text-[18px] text-textSecondary' />
            <div>
              <Typography variant='body2'>Verifikasi QR</Typography>
              <Typography variant='caption' color='text.secondary'>
                Kode QR dibuat otomatis sesuai ID dan kode verifikasi peserta.
              </Typography>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default PreviewActions
