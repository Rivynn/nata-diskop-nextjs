'use client'

import { useEffect, useMemo, useState } from 'react'

import Button from '@mui/material/Button'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'

import CustomTextField from '@core/components/mui/TextField'
import type { ParticipantHistoryItem } from '@/services/participant/participantHistory.service'

type Props = {
  items: ParticipantHistoryItem[]
  onFilterChange: (filtered: ParticipantHistoryItem[]) => void
  onResetPage?: () => void
}

export const getHistoryResultMeta = (item: ParticipantHistoryItem) => {
  if (item.trainingStatus === 'CANCELLED' || item.attendanceStatus === 'CANCELLED') {
    return { label: 'Dibatalkan', color: 'secondary' as const, icon: 'tabler-ban' }
  }

  if (item.isPassed === true || item.assessmentStatus === 'PASSED') {
    return { label: 'Lulus', color: 'success' as const, icon: 'tabler-circle-check' }
  }

  if (item.isPassed === false && item.assessmentStatus === 'FAILED') {
    return { label: 'Tidak Lulus', color: 'error' as const, icon: 'tabler-circle-x' }
  }

  if (item.assessmentStatus === 'REMEDIAL') {
    return { label: 'Remedial', color: 'warning' as const, icon: 'tabler-refresh' }
  }

  if (item.attendanceStatus === 'COMPLETED' || item.trainingStatus === 'COMPLETED') {
    return { label: 'Selesai', color: 'info' as const, icon: 'tabler-check' }
  }

  return { label: 'Tercatat', color: 'primary' as const, icon: 'tabler-bookmark' }
}

const HistoryTableFilters = ({ items, onFilterChange, onResetPage }: Props) => {
  const [resultFilter, setResultFilter] = useState('ALL')
  const [certFilter, setCertFilter] = useState('ALL')
  const [methodFilter, setMethodFilter] = useState('ALL')

  const methods = useMemo(() => {
    return Array.from(new Set(items.map(i => i.method).filter(Boolean)))
  }, [items])

  useEffect(() => {
    const filtered = items.filter(item => {
      const badge = getHistoryResultMeta(item)

      const matchResult =
        resultFilter === 'ALL' ||
        (resultFilter === 'PASSED' && badge.label === 'Lulus') ||
        (resultFilter === 'COMPLETED' && ['Lulus', 'Selesai'].includes(badge.label)) ||
        (resultFilter === 'OTHER' && !['Lulus', 'Selesai'].includes(badge.label))

      const matchCert =
        certFilter === 'ALL' ||
        (certFilter === 'ISSUED' && item.certificateStatus === 'ISSUED') ||
        (certFilter === 'NONE' && item.certificateStatus !== 'ISSUED')

      const matchMethod = methodFilter === 'ALL' || item.method === methodFilter

      return matchResult && matchCert && matchMethod
    })

    onFilterChange(filtered)
  }, [items, resultFilter, certFilter, methodFilter, onFilterChange])

  const handleReset = () => {
    setResultFilter('ALL')
    setCertFilter('ALL')
    setMethodFilter('ALL')
    onResetPage?.()
  }

  const hasActiveFilter =
    resultFilter !== 'ALL' || certFilter !== 'ALL' || methodFilter !== 'ALL'

  return (
    <CardContent className='pt-2 pb-4'>
      <Grid container spacing={4} alignItems='flex-end'>
        <Grid size={{ xs: 12, sm: 4, md: 3.5 }}>
          <CustomTextField
            select
            fullWidth
            size='small'
            label='Hasil Evaluasi'
            value={resultFilter}
            onChange={e => {
              setResultFilter(e.target.value)
              onResetPage?.()
            }}
          >
            <MenuItem value='ALL'>Semua Hasil</MenuItem>
            <MenuItem value='PASSED'>Lulus</MenuItem>
            <MenuItem value='COMPLETED'>Lulus & Selesai</MenuItem>
            <MenuItem value='OTHER'>Lainnya</MenuItem>
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 4, md: 3.5 }}>
          <CustomTextField
            select
            fullWidth
            size='small'
            label='Status Sertifikat'
            value={certFilter}
            onChange={e => {
              setCertFilter(e.target.value)
              onResetPage?.()
            }}
          >
            <MenuItem value='ALL'>Semua Sertifikat</MenuItem>
            <MenuItem value='ISSUED'>Sudah Terbit</MenuItem>
            <MenuItem value='NONE'>Belum Terbit</MenuItem>
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 4, md: 3 }}>
          <CustomTextField
            select
            fullWidth
            size='small'
            label='Metode Kelas'
            value={methodFilter}
            onChange={e => {
              setMethodFilter(e.target.value)
              onResetPage?.()
            }}
          >
            <MenuItem value='ALL'>Semua Metode</MenuItem>
            {methods.map(m => (
              <MenuItem key={m} value={m}>
                {m}
              </MenuItem>
            ))}
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, md: 2 }}>
          <Button
            fullWidth
            size='small'
            variant='tonal'
            color='secondary'
            disabled={!hasActiveFilter}
            onClick={handleReset}
            startIcon={<i className='tabler-filter-off' />}
          >
            Reset
          </Button>
        </Grid>
      </Grid>
    </CardContent>
  )
}

export default HistoryTableFilters
