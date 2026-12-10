'use client'

// React Imports
import { useState } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid2'

// Type Imports
import type { Mode } from '@core/types'

// Hook & Component Imports
import { useTrainings } from '@/hooks/useTrainings'
import TrainingHeader from './TrainingHeader'
import Trainings from './Trainings'
import type { TrainingRecord } from '@/types/admin/trainingTypes'

type Props = {
  trainingData?: TrainingRecord[]
  mode: Mode
  readOnly?: boolean
  basePath?: string
}

const TrainingList = ({
  trainingData,
  mode,
  readOnly = false,
  basePath = '/admin/trainings'
}: Props) => {
  // States
  const [searchValue, setSearchValue] = useState('')

  const { trainings, loading, mutating, error, refetch, deleteTraining } =
    useTrainings({
      initialData: trainingData as unknown as any[],
      search: searchValue
    })

  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <TrainingHeader
          mode={mode}
          searchValue={searchValue}
          setSearchValue={setSearchValue}
          readOnly={readOnly}
        />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <Trainings
          trainingData={(trainings as unknown as TrainingRecord[]) ?? trainingData}
          searchValue={searchValue}
          loading={loading || mutating}
          error={error}
          readOnly={readOnly}
          basePath={basePath}
          onRetry={() => refetch()}
          onDeleteTraining={
            readOnly
              ? undefined
              : async id => {
                  await deleteTraining(id)
                }
          }
        />
      </Grid>
    </Grid>
  )
}

export default TrainingList
