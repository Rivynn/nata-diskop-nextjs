'use client'

import Grid from '@mui/material/Grid2'

import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

import PersonalInformation from './PersonalInformation'
import ContactInformation from './ContactInformation'

type Props = {
  instructorId: string
  detailsState?: UseInstructorDetailsReturn
}

const Personal = ({ detailsState }: Props) => {
  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <PersonalInformation detailsState={detailsState} />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <ContactInformation detailsState={detailsState} />
      </Grid>
    </Grid>
  )
}

export default Personal
