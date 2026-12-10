'use client'

import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import Grid from '@mui/material/Grid2'

import { useParticipantProfileForm } from '@/hooks/participant/useParticipantProfileForm'
import ParticipantProfileHeader from './ParticipantProfileHeader'
import ParticipantAccountCard from './ParticipantAccountCard'
import ParticipantPersonalCard from './ParticipantPersonalCard'
import ParticipantCareerCard from './ParticipantCareerCard'
import ParticipantGoalsCard from './ParticipantGoalsCard'
import ParticipantDocumentsCard from './ParticipantDocumentsCard'
import ParticipantStatusCard from './ParticipantStatusCard'

const ParticipantProfileIndex = () => {
  const form = useParticipantProfileForm()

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

      {form.submitSuccess && (
        <Grid size={{ xs: 12 }}>
          <Alert severity='success'>{form.submitSuccess}</Alert>
        </Grid>
      )}

      <Grid size={{ xs: 12 }}>
        <ParticipantProfileHeader form={form} />
      </Grid>

      <Grid size={{ xs: 12, md: 8 }}>
        <Grid container spacing={6}>
          <Grid size={{ xs: 12 }}>
            <ParticipantAccountCard form={form} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <ParticipantPersonalCard form={form} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <ParticipantCareerCard form={form} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <ParticipantGoalsCard form={form} />
          </Grid>
        </Grid>
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <Grid container spacing={6}>
          <Grid size={{ xs: 12 }}>
            <ParticipantStatusCard form={form} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <ParticipantDocumentsCard form={form} />
          </Grid>
        </Grid>
      </Grid>
    </Grid>
  )
}

export default ParticipantProfileIndex
