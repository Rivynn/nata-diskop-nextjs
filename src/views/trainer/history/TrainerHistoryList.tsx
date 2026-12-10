'use client'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'

// Hook Imports
import { useTrainerHistory } from '@/hooks/trainer/useTrainerHistory'

// Component Imports
import TrainerHistoryTable from './TrainerHistoryTable'

const TrainerHistoryList = () => {
  const { records, courses, loading, error, refetch } = useTrainerHistory()

  return (
    <Grid container spacing={6}>
      {error && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            action={
              <Button color='inherit' size='small' onClick={refetch}>
                Muat Ulang
              </Button>
            }
          >
            {error}
          </Alert>
        </Grid>
      )}

      <Grid size={{ xs: 12 }}>
        <TrainerHistoryTable
          tableData={records}
          courses={courses}
          loading={loading}
        />
      </Grid>
    </Grid>
  )
}

export default TrainerHistoryList
