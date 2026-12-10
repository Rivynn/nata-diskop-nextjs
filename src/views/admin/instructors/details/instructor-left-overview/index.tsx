'use client'

import Grid from '@mui/material/Grid2'

import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

import InstructorDetails from './InstructorDetails'

type Props = {
  detailsState?: UseInstructorDetailsReturn
}

const InstructorLeftOverview = ({ detailsState }: Props) => {
  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <InstructorDetails detailsState={detailsState} />
      </Grid>
    </Grid>
  )
}

export default InstructorLeftOverview
