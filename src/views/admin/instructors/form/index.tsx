'use client'

import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import Grid from '@mui/material/Grid2'

import { useInstructorForm } from '@/hooks/instructor/useInstructorForm'
import InstructorFormHeader from './InstructorFormHeader'
import InstructorAccount from './InstructorAccount'
import InstructorInformation from './InstructorInformation'
import InstructorProfileBio from './InstructorProfileBio'
import InstructorEngagement from './InstructorEngagement'
import InstructorDocuments from './InstructorDocuments'

type Props = {
  mode: 'create' | 'edit'
  instructorId?: string
}

const InstructorForm = ({ mode, instructorId }: Props) => {
  const form = useInstructorForm({ mode, instructorId })

  if (form.loadingInitial) {
    return (
      <div className='flex items-center justify-center py-20'>
        <CircularProgress />
      </div>
    )
  }

  return (
    <Grid container spacing={6}>
      {form.submitError && (
        <Grid size={{ xs: 12 }}>
          <Alert severity='error' onClose={() => form.setSubmitError('')}>
            {form.submitError}
          </Alert>
        </Grid>
      )}

      <Grid size={{ xs: 12 }}>
        <InstructorFormHeader form={form} />
      </Grid>

      <Grid size={{ xs: 12, md: 8 }}>
        <Grid container spacing={6}>
          <Grid size={{ xs: 12 }}>
            <InstructorAccount form={form} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <InstructorInformation form={form} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <InstructorProfileBio form={form} />
          </Grid>
        </Grid>
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <Grid container spacing={6}>
          <Grid size={{ xs: 12 }}>
            <InstructorEngagement form={form} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <InstructorDocuments form={form} />
          </Grid>
        </Grid>
      </Grid>
    </Grid>
  )
}

export default InstructorForm
