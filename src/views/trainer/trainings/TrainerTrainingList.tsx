'use client'

// React Imports
import { useState } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid2'

// Type Imports
import type { Mode } from '@core/types'

// Hook & Component Imports
import { useTrainerTrainings } from '@/hooks/trainer/useTrainerTrainings'
import TrainerTrainingHeader from './TrainerTrainingHeader'
import TrainerTrainingCards from './TrainerTrainingCards'

type Props = {
  mode: Mode
}

const TrainerTrainingList = ({ mode }: Props) => {
  const [searchValue, setSearchValue] = useState('')
  const { courses, stats, loading, error, refetch } = useTrainerTrainings()

  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <TrainerTrainingHeader
          mode={mode}
          searchValue={searchValue}
          setSearchValue={setSearchValue}
          totalCount={stats.totalTrainings}
          ongoingCount={stats.ongoingTrainings}
        />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <TrainerTrainingCards
          courses={courses}
          searchValue={searchValue}
          loading={loading}
          error={error}
          onRetry={refetch}
        />
      </Grid>
    </Grid>
  )
}

export default TrainerTrainingList
