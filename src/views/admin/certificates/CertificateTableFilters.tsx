'use client'

import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'

import CustomTextField from '@core/components/mui/TextField'
import type { CertificateStatus } from '@/types/apps/certificateTypes'

type TrainingOption = {
  id: string
  name: string
}

type CertificateTableFiltersProps = {
  statusFilter: CertificateStatus | 'all'
  onStatusChange: (value: CertificateStatus | 'all') => void
  trainingFilter: string
  onTrainingChange: (value: string) => void
  issuerFilter: string
  onIssuerChange: (value: string) => void
  trainingOptions: TrainingOption[]
  issuerOptions: string[]
  onReset: () => void
}

const CertificateTableFilters = ({
                                   statusFilter,
                                   onStatusChange,
                                   trainingFilter,
                                   onTrainingChange,
                                   issuerFilter,
                                   onIssuerChange,
                                   trainingOptions,
                                   issuerOptions,
                                   onReset
                                 }: CertificateTableFiltersProps) => {
  return (
    <div className='flex flex-col md:flex-row gap-4 p-6 pt-0'>
      <CustomTextField
        select
        fullWidth
        label='Status Sertifikat'
        value={statusFilter}
        onChange={e =>
          onStatusChange(e.target.value as CertificateStatus | 'all')
        }
      >
        <MenuItem value='all'>Semua Status</MenuItem>
        <MenuItem value='issued'>Terbit</MenuItem>
        <MenuItem value='pending'>Menunggu</MenuItem>
        <MenuItem value='revoked'>Dibatalkan</MenuItem>
      </CustomTextField>

      <CustomTextField
        select
        fullWidth
        label='Pelatihan'
        value={trainingFilter}
        onChange={e => onTrainingChange(e.target.value)}
      >
        <MenuItem value='all'>Semua Pelatihan</MenuItem>
        {trainingOptions.map(t => (
          <MenuItem key={t.id} value={t.id}>
            {t.name}
          </MenuItem>
        ))}
      </CustomTextField>

      <CustomTextField
        select
        fullWidth
        label='Diterbitkan Oleh'
        value={issuerFilter}
        onChange={e => onIssuerChange(e.target.value)}
      >
        <MenuItem value='all'>Semua Penerbit</MenuItem>
        {issuerOptions.map(issuer => (
          <MenuItem key={issuer} value={issuer}>
            {issuer}
          </MenuItem>
        ))}
      </CustomTextField>

      <div className='flex items-end'>
        <Button
          color='secondary'
          variant='outlined'
          onClick={onReset}
          startIcon={<i className='tabler-refresh' />}
          className='whitespace-nowrap max-md:is-full'
        >
          Reset
        </Button>
      </div>
    </div>
  )
}

export default CertificateTableFilters
