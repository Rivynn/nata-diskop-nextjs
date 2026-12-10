// MUI Imports
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'

// View Imports
import TrainerEvaluationsView from '@views/trainer/evaluations/TrainerEvaluationsView'

const TrainerEvaluationsPage = () => {
  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <Typography variant='h4'>Evaluasi Pelatih</Typography>
        <Typography variant='body2' color='text.secondary'>
          Ringkasan rating, statistik mingguan, dan ulasan evaluasi yang diterima.
        </Typography>
      </Grid>

      <Grid size={{ xs: 12 }}>
        <TrainerEvaluationsView />
      </Grid>
    </Grid>
  )
}

export default TrainerEvaluationsPage
