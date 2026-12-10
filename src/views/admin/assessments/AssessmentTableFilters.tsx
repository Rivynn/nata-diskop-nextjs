'use client'

// MUI Imports
import Button from '@mui/material/Button'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import type { AssessmentStatus } from '@/types/apps/assessmentTypes'

type TrainingOption = {
  id: string
  name: string
}

type AssessmentTableFiltersProps = {
  trainingFilter: string
  onTrainingChange: (value: string) => void
  statusFilter: AssessmentStatus | 'all'
  onStatusChange: (value: AssessmentStatus | 'all') => void
  trainingOptions: TrainingOption[]
  onReset: () => void
}

const AssessmentTableFilters = ({
                                  trainingFilter,
                                  onTrainingChange,
                                  statusFilter,
                                  onStatusChange,
                                  trainingOptions,
                                  onReset
                                }: AssessmentTableFiltersProps) => {
  return (
    <CardContent>
      <Grid container spacing={6} alignItems='flex-end'>
        {/* Pelatihan */}
        <Grid size={{ xs: 12, sm: 6, md: 5 }}>
          <CustomTextField
            select
            fullWidth
            id='select-training'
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

        {/* Status Kelulusan */}
        <Grid size={{ xs: 12, sm: 6, md: 5 }}>
          <CustomTextField
            select
            fullWidth
            id='select-status'
            label='Status Kelulusan'
            value={statusFilter}
            onChange={e =>
              onStatusChange(e.target.value as AssessmentStatus | 'all')
            }
            slotProps={{
              select: {
                displayEmpty: true
              }
            }}
          >
            <MenuItem value='all'>Semua Status</MenuItem>
            <MenuItem value='passed'>Lulus</MenuItem>
            <MenuItem value='failed'>Belum Lulus</MenuItem>
            <MenuItem value='pending'>Belum Dinilai</MenuItem>
          </CustomTextField>
        </Grid>

        {/* Tombol Reset */}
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

export default AssessmentTableFilters
