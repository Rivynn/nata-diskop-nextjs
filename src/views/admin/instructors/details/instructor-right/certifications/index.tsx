'use client'

import Grid from '@mui/material/Grid2'

import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

import CertificationListTable from './CertificationListTable'

type Props = {
  instructorId: string
  detailsState?: UseInstructorDetailsReturn
}

const Certifications = ({ instructorId, detailsState }: Props) => {
  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <CertificationListTable
          instructorId={instructorId}
          detailsState={detailsState}
        />
      </Grid>
    </Grid>
  )
}

export default Certifications
