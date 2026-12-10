'use client'

import Grid from '@mui/material/Grid2'

import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

import ActivityTimeline from './ActivityTimeline'

type Props = {
  instructorId: string
  detailsState?: UseInstructorDetailsReturn
}

const Activity = ({ instructorId, detailsState }: Props) => {
  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <ActivityTimeline
          instructorId={instructorId}
          detailsState={detailsState}
        />
      </Grid>
    </Grid>
  )
}

export default Activity
