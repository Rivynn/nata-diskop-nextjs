'use client'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid2'

import { useTrainerTrainingAssessments } from '@/hooks/trainer/useTrainerTrainingAssessments'
import AssessmentCards from './AssessmentCards'
import AssessmentTable from './AssessmentTable'

type Props = {
  trainingId: string
}

const TrainingAssessmentsView = ({ trainingId }: Props) => {
  const {
    training,
    stats,
    assessments,
    loading,
    submitting,
    error,
    setError,
    refetch,
    saveAssessment
  } = useTrainerTrainingAssessments(trainingId)

  return (
    <Grid container spacing={6}>
      {error && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            onClose={() => setError(null)}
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
        <AssessmentCards stats={stats} passingScore={training?.passingScore} />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <AssessmentTable
          assessments={assessments}
          trainingTitle={
            training
              ? `${training.code} • ${training.title}${
                training.batchLabel ? ` (${training.batchLabel})` : ''
              }`
              : undefined
          }
          passingScore={training?.passingScore ?? 75}
          loading={loading}
          submitting={submitting}
          onSaveScore={saveAssessment}
        />
      </Grid>
    </Grid>
  )
}

export default TrainingAssessmentsView
