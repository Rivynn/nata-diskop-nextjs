'use client'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'

import { useStaffDashboard } from '@/hooks/staff/useStaffDashboard'
import StaffActionRequired from './StaffActionRequired'
import StaffParticipantOverview from './StaffParticipantOverview'
import StaffRecentCertificates from './StaffRecentCertificates'
import StaffRecentRegistrations from './StaffRecentRegistrations'
import StaffStatisticsCards from './StaffStatisticsCards'
import StaffTrainingOverview from './StaffTrainingOverview'
import StaffWelcomeCard from './StaffWelcomeCard'

const StaffDashboardView = () => {
  const { data, loading, error, setPeriod, refresh } = useStaffDashboard()

  return (
    <Grid container spacing={6}>
      {loading && (
        <Grid size={{ xs: 12 }}>
          <LinearProgress className='rounded' />
        </Grid>
      )}

      {error && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            action={
              <Button color='inherit' size='small' onClick={() => void refresh()}>
                Muat Ulang
              </Button>
            }
          >
            {error}
          </Alert>
        </Grid>
      )}

      {/* Welcome */}
      <Grid size={{ xs: 12 }}>
        <StaffWelcomeCard dashboard={data} />
      </Grid>

      {/* Statistics */}
      <Grid size={{ xs: 12 }}>
        <StaffStatisticsCards dashboard={data} />
      </Grid>

      {/* Training Categories & Participant Status */}
      <Grid size={{ xs: 12, lg: 8 }}>
        <StaffTrainingOverview dashboard={data} onPeriodChange={setPeriod} />
      </Grid>

      <Grid size={{ xs: 12, lg: 4 }}>
        <StaffParticipantOverview dashboard={data} />
      </Grid>

      {/* Recent Registrations & Action Required */}
      <Grid size={{ xs: 12, lg: 8 }}>
        <StaffRecentRegistrations
          registrations={data?.recentRegistrations ?? []}
          loading={loading}
        />
      </Grid>

      <Grid size={{ xs: 12, lg: 4 }}>
        <StaffActionRequired items={data?.actionItems ?? []} />
      </Grid>

      {/* Certificate Monitoring */}
      <Grid size={{ xs: 12 }}>
        <StaffRecentCertificates
          certificates={data?.recentCertificates ?? []}
          loading={loading}
        />
      </Grid>
    </Grid>
  )
}

export default StaffDashboardView
