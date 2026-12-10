'use client'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'

// Hook Imports
import { useTrainerEvaluations } from '@/hooks/trainer/useTrainerEvaluations'

// Component Imports
import EvaluationsStatistics from './EvaluationsStatistics'
import TotalEvaluations from './TotalEvaluations'
import TrainerEvaluationsTable from './TrainerEvaluationsTable'

const TrainerEvaluationsView = () => {
  const { evaluations, summary, loading, error, refetch } = useTrainerEvaluations()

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

      <Grid size={{ xs: 12, md: 6 }}>
        <EvaluationsStatistics summary={summary} />
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <TotalEvaluations summary={summary} />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <TrainerEvaluationsTable evaluationsData={evaluations} loading={loading} />
      </Grid>
    </Grid>
  )
}

export default TrainerEvaluationsView
