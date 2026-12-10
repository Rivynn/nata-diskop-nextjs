// MUI Imports
import Grid from '@mui/material/Grid2'

// View Imports (sesuaikan path @views milikmu)
import TrainerWelcomeCard from '@views/trainer/dashboard/TrainerWelcomeCard'
import TrainerAssignedCoursesTable from '@views/trainer/dashboard/TrainerAssignedCoursesTable'
import TrainerUpcomingSessions from '@views/trainer/dashboard/TrainerUpcomingSessions'
import TrainerRatingOverview from '@views/trainer/dashboard/TrainerRatingOverview'
import TrainerAssignmentProgress from '@views/trainer/dashboard/TrainerAssignmentProgress'

const TrainerDashboardPage = () => {
  return (
    <Grid container spacing={6}>
      {/* Sambutan, Ringkasan Utama & Donut Estimasi Jam Sesi */}
      <Grid size={{ xs: 12 }}>
        <TrainerWelcomeCard />
      </Grid>

      {/* Jadwal Mengajar Terdekat (Lintas Kelas) */}
      <Grid size={{ xs: 12, md: 6, lg: 4 }}>
        <TrainerUpcomingSessions />
      </Grid>

      {/* Progres Sesi & Tugas Lintas Kelas */}
      <Grid size={{ xs: 12, md: 6, lg: 4 }}>
        <TrainerAssignmentProgress />
      </Grid>

      {/* Ringkasan Rating & Evaluasi Instruktur */}
      <Grid size={{ xs: 12, lg: 4 }}>
        <TrainerRatingOverview />
      </Grid>

      {/* Daftar Kelas / Pelatihan yang Diampu + Tombol Masuk Workspace Kelas */}
      <Grid size={{ xs: 12 }}>
        <TrainerAssignedCoursesTable />
      </Grid>
    </Grid>
  )
}

export default TrainerDashboardPage
