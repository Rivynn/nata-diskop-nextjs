'use client'

import { useState } from 'react'

import Alert from '@mui/material/Alert'
import Grid from '@mui/material/Grid2'

import { useParticipantCatalog } from '@/hooks/participant/useParticipantCatalog'
import type { Mode } from '@core/types'

import ParticipantCatalogHeader from './ParticipantCatalogHeader'
import ParticipantCatalogGrid, { type CatalogTrainingItem } from './ParticipantCatalogGrid'

type Props = {
  initialTrainings?: CatalogTrainingItem[]
  mode: Mode
}

const ParticipantCatalogList = ({ initialTrainings = [], mode }: Props) => {
  const [searchValue, setSearchValue] = useState('')

  const {
    trainings,
    loading,
    error,
    enrollingId,
    feedback,
    setFeedback,
    stats,
    activeUnfinishedTrainings,
    hasActiveUnfinishedTraining,
    refetch,
    enrollTraining
  } = useParticipantCatalog(initialTrainings)

  return (
    <Grid container spacing={6}>
      {feedback && (
        <Grid size={{ xs: 12 }}>
          <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>
            {feedback.message}
          </Alert>
        </Grid>
      )}

      {hasActiveUnfinishedTraining && (
        <Grid size={{ xs: 12 }}>
          <Alert severity='warning' icon={<i className='tabler-lock' />}>
            Kamu masih memiliki pelatihan yang belum selesai (
            <strong>{activeUnfinishedTrainings[0].title}</strong>). Selesaikan pelatihan tersebut
            terlebih dahulu untuk dapat mendaftar pelatihan baru.
          </Alert>
        </Grid>
      )}

      <Grid size={{ xs: 12 }}>
        <ParticipantCatalogHeader
          mode={mode}
          searchValue={searchValue}
          setSearchValue={setSearchValue}
          totalCount={stats.total}
          openCount={stats.openCount}
          enrolledCount={stats.enrolledCount}
          onRefresh={refetch}
          loading={loading}
        />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <ParticipantCatalogGrid
          trainings={trainings}
          searchValue={searchValue}
          loading={loading}
          error={error}
          onRetry={refetch}
          hasActiveUnfinishedTraining={hasActiveUnfinishedTraining}
          activeUnfinishedTitle={activeUnfinishedTrainings[0]?.title}
          enrollingId={enrollingId}
          onEnroll={enrollTraining}
        />
      </Grid>
    </Grid>
  )
}

export default ParticipantCatalogList
