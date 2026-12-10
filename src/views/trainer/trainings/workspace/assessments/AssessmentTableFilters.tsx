'use client'

import Button from '@mui/material/Button'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'
import CustomTextField from '@core/components/mui/TextField'

type StatusFilter = 'all' | 'passed' | 'failed' | 'pending'

type Props = {
  statusFilter: StatusFilter
  onStatusChange: (value: StatusFilter) => void
  onReset: () => void
}

const AssessmentTableFilters = ({
                                  statusFilter,
                                  onStatusChange,
                                  onReset
                                }: Props) => {
  return (
    <CardContent>
      <Grid container spacing={6} alignItems='flex-end'>
        <Grid size={{ xs: 12, sm: 9, md: 10 }}>
          <CustomTextField
            select
            fullWidth
            id='select-assessment-status'
            label='Status Penilaian'
            value={statusFilter}
            onChange={e => onStatusChange(e.target.value as StatusFilter)}
            slotProps={{ select: { displayEmpty: true } }}
          >
            <MenuItem value='all'>Semua Status</MenuItem>
            <MenuItem value='pending'>Belum Dinilai</MenuItem>
            <MenuItem value='passed'>Lulus</MenuItem>
            <MenuItem value='failed'>Belum Lulus</MenuItem>
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 3, md: 2 }}>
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
