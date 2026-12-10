'use client'

import Grid from '@mui/material/Grid2'

import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

import InstructorStatisticsCard from './InstructorStatisticsCard'
import TrainingListTable from './TrainingListTable'

type Props = {
  instructorId: string
  detailsState?: UseInstructorDetailsReturn
}

const Overview = ({ instructorId, detailsState }: Props) => {
  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <InstructorStatisticsCard detailsState={detailsState} />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <TrainingListTable instructorId={instructorId} detailsState={detailsState} />
      </Grid>
    </Grid>
  )
}

export default Overview
