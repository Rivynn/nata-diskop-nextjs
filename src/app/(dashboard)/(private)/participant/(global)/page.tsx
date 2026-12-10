import Grid from '@mui/material/Grid2'

import ParticipantWelcomeCard from '@/views/participant/dashboard/ParticipantWelcomeCard'
import ParticipantRegistrationStatusCard from '@/views/participant/dashboard/ParticipantRegistrationStatusCard'
import ParticipantUpcomingSessionCard from '@/views/participant/dashboard/ParticipantUpcomingSessionCard'
import ParticipantTrainingsTable from '@/views/participant/dashboard/ParticipantTrainingsTable'

const ParticipantDashboardPage = () => {
  return (
    <Grid container spacing={6}>
      {/* Sambutan, Kelengkapan Biodata & Ringkasan */}
      <Grid size={{ xs: 12 }}>
        <ParticipantWelcomeCard />
      </Grid>

      {/* Status ACC Admin / Pegawai */}
      <Grid size={{ xs: 12, md: 6 }}>
        <ParticipantRegistrationStatusCard />
      </Grid>

      {/* Jadwal Sesi Terdekat */}
      <Grid size={{ xs: 12, md: 6 }}>
        <ParticipantUpcomingSessionCard />
      </Grid>

      {/* Daftar Pelatihan & Sertifikat */}
      <Grid size={{ xs: 12 }}>
        <ParticipantTrainingsTable />
      </Grid>
    </Grid>
  )
}

export default ParticipantDashboardPage
