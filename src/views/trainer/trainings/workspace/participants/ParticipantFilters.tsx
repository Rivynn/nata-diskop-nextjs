'use client'

// MUI Imports
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

type Props = {
  statusFilter: string
  evaluationFilter: string
  onStatusFilterChange: (value: string) => void
  onEvaluationFilterChange: (value: string) => void
}

const ParticipantFilters = ({
                              statusFilter,
                              evaluationFilter,
                              onStatusFilterChange,
                              onEvaluationFilterChange
                            }: Props) => {
  return (
    <CardContent>
      <Grid container spacing={6}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <CustomTextField
            select
            fullWidth
            id='select-participant-status'
            value={statusFilter}
            onChange={e => onStatusFilterChange(e.target.value)}
            slotProps={{ select: { displayEmpty: true } }}
          >
            <MenuItem value=''>Semua Status Peserta</MenuItem>
            <MenuItem value='REGISTERED'>Terdaftar</MenuItem>
            <MenuItem value='ATTENDED'>Mengikuti</MenuItem>
            <MenuItem value='COMPLETED'>Tuntas</MenuItem>
            <MenuItem value='ABSENT'>Tidak Hadir</MenuItem>
            <MenuItem value='CANCELLED'>Dibatalkan</MenuItem>
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <CustomTextField
            select
            fullWidth
            id='select-evaluation-status'
            value={evaluationFilter}
            onChange={e => onEvaluationFilterChange(e.target.value)}
            slotProps={{ select: { displayEmpty: true } }}
          >
            <MenuItem value=''>Semua Status Evaluasi</MenuItem>
            <MenuItem value='PASSED'>Lulus</MenuItem>
            <MenuItem value='NOT_PASSED'>Belum Lulus</MenuItem>
            <MenuItem value='UNGRADED'>Belum Dinilai</MenuItem>
          </CustomTextField>
        </Grid>
      </Grid>
    </CardContent>
  )
}

export default ParticipantFilters
