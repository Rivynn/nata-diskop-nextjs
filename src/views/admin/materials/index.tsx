'use client'

import Alert from '@mui/material/Alert'
import Grid from '@mui/material/Grid2'

import { useMaterials } from '@/hooks/material/useMaterials'
import type { TrainingProgram } from '@/types/apps/materialTypes'

import MaterialCards from './MaterialCards'
import MaterialTable from './MaterialTable'

const MaterialList = ({
                        initialData
                      }: {
  initialData?: TrainingProgram[] | null
}) => {
  const { programs, loading, error, refetch, saveTopic, deleteTopic } =
    useMaterials(initialData)

  return (
    <Grid container spacing={6}>
      {error ? (
        <Grid size={{ xs: 12 }}>
          <Alert severity='error'>{error}</Alert>
        </Grid>
      ) : null}

      <Grid size={{ xs: 12 }}>
        <MaterialCards data={programs} loading={loading} />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <MaterialTable
          tableData={programs}
          loading={loading}
          onRefresh={refetch}
          onSaveTopic={saveTopic}
          onDeleteTopic={deleteTopic}
        />
      </Grid>
    </Grid>
  )
}

export default MaterialList
