'use client'

import Alert from '@mui/material/Alert'
import Grid from '@mui/material/Grid2'

import { useAssessment } from '@/hooks/assessment/useAssessment'
import AssessmentCards from './AssessmentCards'
import AssessmentTable from './AssessmentTable'

const AssessmentList = () => {
  const assessmentState = useAssessment()

  return (
    <Grid container spacing={6}>
      {assessmentState.error && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            onClose={() => assessmentState.setError(null)}
          >
            {assessmentState.error}
          </Alert>
        </Grid>
      )}

      {/* Bagian Atas: Kartu Statistik */}
      <Grid size={{ xs: 12 }}>
        <AssessmentCards stats={assessmentState.stats} />
      </Grid>

      {/* Bagian Bawah: Tabel Data */}
      <Grid size={{ xs: 12 }}>
        <AssessmentTable assessmentState={assessmentState} />
      </Grid>
    </Grid>
  )
}

export default AssessmentList
