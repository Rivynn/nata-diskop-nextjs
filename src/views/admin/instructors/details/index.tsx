'use client'

import Grid from '@mui/material/Grid2'
import Alert from '@mui/material/Alert'
import Skeleton from '@mui/material/Skeleton'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'

import { useInstructorDetails } from '@/hooks/instructor/useInstructorDetails'

import InstructorDetailsHeader from './InstructorDetailsHeader'
import InstructorLeftOverview from './instructor-left-overview'
import InstructorRight from './instructor-right'

type Props = {
  instructorId: string
}

const InstructorDetails = ({ instructorId }: Props) => {
  const detailsState = useInstructorDetails(instructorId)

  if (detailsState.loading && !detailsState.detail) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={72} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent className='flex flex-col gap-4'>
              <Skeleton variant='circular' width={96} height={96} className='mx-auto' />
              <Skeleton variant='text' height={32} />
              <Skeleton variant='rounded' height={180} />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent className='flex flex-col gap-4'>
              <Skeleton variant='rounded' height={48} />
              <Skeleton variant='rounded' height={260} />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    )
  }

  return (
    <Grid container spacing={6}>
      {detailsState.error && (
        <Grid size={{ xs: 12 }}>
          <Alert severity='error'>{detailsState.error}</Alert>
        </Grid>
      )}

      {/* Header */}
      <Grid size={{ xs: 12 }}>
        <InstructorDetailsHeader
          instructorId={instructorId}
          detailsState={detailsState}
        />
      </Grid>

      {/* Left Overview */}
      <Grid size={{ xs: 12, md: 4 }}>
        <InstructorLeftOverview detailsState={detailsState} />
      </Grid>

      {/* Right Content */}
      <Grid size={{ xs: 12, md: 8 }}>
        <InstructorRight
          instructorId={instructorId}
          detailsState={detailsState}
        />
      </Grid>
    </Grid>
  )
}

export default InstructorDetails
