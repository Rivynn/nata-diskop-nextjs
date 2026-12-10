'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import Button from '@mui/material/Button'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'

import type {
  RegistrationStatus,
  TrainingRegistrationTableType
} from '@/types/apps/registrationTypes'

import CustomTextField from '@core/components/mui/TextField'

type TableFiltersProps = {
  setData: (data: TrainingRegistrationTableType[]) => void
  tableData?: TrainingRegistrationTableType[] | null
  onResetPage?: () => void
}

const TableFilters = ({
                        setData,
                        tableData = [],
                        onResetPage
                      }: TableFiltersProps) => {
  const list = useMemo(() => tableData ?? [], [tableData])
  const isMountedRef = useRef(false)

  const [statusFilter, setStatusFilter] = useState<RegistrationStatus | ''>('')
  const [trainingFilter, setTrainingFilter] = useState('')
  const [batchFilter, setBatchFilter] = useState('')

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const trainingOptions = useMemo(() => {
    const map = new Map<string, string>()

    list.forEach(item => {
      if (!item.trainingId) return
      const label =
        item.trainingName?.trim() ||
        item.trainingCode?.trim() ||
        item.trainingId
      if (!map.has(item.trainingId)) {
        map.set(item.trainingId, label)
      }
    })

    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'id'))
  }, [list])

  const batchOptions = useMemo(() => {
    return Array.from(
      new Set(
        list
          .map(item => item.trainingBatch?.trim())
          .filter((val): val is string => Boolean(val))
      )
    ).sort((a, b) => a.localeCompare(b, 'id'))
  }, [list])

  useEffect(() => {
    if (!isMountedRef.current) return

    const nextFiltered = list.filter(item => {
      if (statusFilter && item.registrationStatus !== statusFilter) {
        return false
      }
      if (trainingFilter && item.trainingId !== trainingFilter) {
        return false
      }
      if (batchFilter && (item.trainingBatch?.trim() ?? '') !== batchFilter) {
        return false
      }

      return true
    })

    setData(nextFiltered)
  }, [statusFilter, trainingFilter, batchFilter, list, setData])

  const handleReset = () => {
    setStatusFilter('')
    setTrainingFilter('')
    setBatchFilter('')
    onResetPage?.()
  }

  return (
    <CardContent>
      <Grid container spacing={6} alignItems='flex-end'>
        <Grid size={{ xs: 12, sm: 4, lg: 3.5 }}>
          <CustomTextField
            select
            fullWidth
            id='select-registration-status'
            label='Status Pendaftaran'
            value={statusFilter}
            onChange={e => {
              setStatusFilter(e.target.value as RegistrationStatus | '')
              onResetPage?.()
            }}
            slotProps={{
              select: { displayEmpty: true }
            }}
          >
            <MenuItem value=''>Semua Status</MenuItem>
            <MenuItem value='pending'>Menunggu</MenuItem>
            <MenuItem value='approved'>Disetujui</MenuItem>
            <MenuItem value='rejected'>Ditolak</MenuItem>
            <MenuItem value='waitlisted'>Daftar Tunggu</MenuItem>
            <MenuItem value='cancelled'>Dibatalkan</MenuItem>
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 4, lg: 4 }}>
          <CustomTextField
            select
            fullWidth
            id='select-registration-training'
            label='Program Pelatihan'
            value={trainingFilter}
            onChange={e => {
              setTrainingFilter(e.target.value)
              onResetPage?.()
            }}
            slotProps={{
              select: { displayEmpty: true }
            }}
          >
            <MenuItem value=''>Semua Pelatihan</MenuItem>
            {trainingOptions.map(training => (
              <MenuItem key={training.id} value={training.id}>
                {training.name}
              </MenuItem>
            ))}
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 4, lg: 3 }}>
          <CustomTextField
            select
            fullWidth
            id='select-registration-batch'
            label='Batch Pelatihan'
            value={batchFilter}
            onChange={e => {
              setBatchFilter(e.target.value)
              onResetPage?.()
            }}
            slotProps={{
              select: { displayEmpty: true }
            }}
          >
            <MenuItem value=''>Semua Batch</MenuItem>
            {batchOptions.map(batch => (
              <MenuItem key={batch} value={batch}>
                {batch}
              </MenuItem>
            ))}
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, lg: 1.5 }} className='flex justify-end'>
          <Button
            fullWidth
            color='secondary'
            variant='outlined'
            onClick={handleReset}
            startIcon={<i className='tabler-refresh' />}
            className='whitespace-nowrap'
          >
            Reset
          </Button>
        </Grid>
      </Grid>
    </CardContent>
  )
}

export default TableFilters
