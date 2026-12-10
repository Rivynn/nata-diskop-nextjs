'use client'

import Button from '@mui/material/Button'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'

import CustomTextField from '@core/components/mui/TextField'
import type { TrainingStatus } from '@/types/apps/attendanceTypes'

type TrainingOption = {
  id: string
  name: string
}

type AttendanceTableFiltersProps = {
  trainingFilter: string
  onTrainingChange: (value: string) => void
  trainingStatusFilter: TrainingStatus | 'all'
  onTrainingStatusChange: (value: TrainingStatus | 'all') => void
  trainingOptions: TrainingOption[]
  onReset: () => void
}

const AttendanceTableFilters = ({
                                  trainingFilter,
                                  onTrainingChange,
                                  trainingStatusFilter,
                                  onTrainingStatusChange,
                                  trainingOptions,
                                  onReset
                                }: AttendanceTableFiltersProps) => {
  return (
    <CardContent>
      <Grid container spacing={6} alignItems='flex-end'>
        <Grid size={{ xs: 12, sm: 6, md: 5 }}>
          <CustomTextField
            select
            fullWidth
            id='select-attendance-training'
            label='Pelatihan'
            value={trainingFilter}
            onChange={e => onTrainingChange(e.target.value)}
            slotProps={{
              select: {
                displayEmpty: true
              }
            }}
          >
            <MenuItem value='all'>Semua Pelatihan</MenuItem>
            {trainingOptions.map(t => (
              <MenuItem key={t.id} value={t.id}>
                {t.name}
              </MenuItem>
            ))}
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 5 }}>
          <CustomTextField
            select
            fullWidth
            id='select-attendance-training-status'
            label='Status Pelatihan'
            value={trainingStatusFilter}
            onChange={e =>
              onTrainingStatusChange(e.target.value as TrainingStatus | 'all')
            }
            slotProps={{
              select: {
                displayEmpty: true
              }
            }}
          >
            <MenuItem value='all'>Semua Status</MenuItem>
            <MenuItem value='upcoming'>Akan Datang</MenuItem>
            <MenuItem value='ongoing'>Berlangsung</MenuItem>
            <MenuItem value='completed'>Selesai</MenuItem>
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, md: 2 }}>
          <Button
            fullWidth
            color='secondary'
            variant='outlined'
            onClick={onReset}
            startIcon={<i className='tabler-refresh' />}
          >
            Reset
          </Button>
        </Grid>
      </Grid>
    </CardContent>
  )
}

export default AttendanceTableFilters
