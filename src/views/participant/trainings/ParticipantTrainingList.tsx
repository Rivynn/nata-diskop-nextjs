'use client'

import { useMemo, useState } from 'react'

import Grid from '@mui/material/Grid2'

import { useParticipantTrainings } from '@/hooks/participant/useParticipantTrainings'
import type { ParticipantTrainingItem } from '@/services/participant/participantTraining.service'
import type { Mode } from '@core/types'

import ParticipantTrainingHeader from './ParticipantTrainingHeader'
import ParticipantTrainingsGrid from './ParticipantTrainingsGrid'

type Props = {
  trainingData?: ParticipantTrainingItem[]
  mode: Mode
}

const ParticipantTrainingList = ({ trainingData = [], mode }: Props) => {
  const [searchValue, setSearchValue] = useState('')

  const { trainings, loading, error, refetch } = useParticipantTrainings(trainingData)

  const stats = useMemo(() => {
    const ongoing = trainings.filter(t => t.status === 'ONGOING').length
    const completed = trainings.filter(
      t => t.status === 'COMPLETED' || t.attendanceStatus === 'COMPLETED'
    ).length

    return {
      total: trainings.length,
      ongoing,
      completed
    }
  }, [trainings])

  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <ParticipantTrainingHeader
          mode={mode}
          searchValue={searchValue}
          setSearchValue={setSearchValue}
          totalCount={stats.total}
          ongoingCount={stats.ongoing}
          completedCount={stats.completed}
          onRefresh={refetch}
          loading={loading}
        />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <ParticipantTrainingsGrid
          trainings={trainings}
          searchValue={searchValue}
          loading={loading}
          error={error}
          onRetry={refetch}
        />
      </Grid>
    </Grid>
  )
}

export default ParticipantTrainingList
