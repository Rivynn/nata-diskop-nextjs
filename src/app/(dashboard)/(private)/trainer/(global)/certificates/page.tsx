// MUI Imports
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'

// View Imports
import TrainerCertificatesView from '@views/trainer/certificates/TrainerCertificatesView'

const TrainerCertificatesPage = () => {
  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <Typography variant='h4'>Sertifikat Peserta</Typography>
        <Typography variant='body2' color='text.secondary'>
          Rekap sertifikat yang diterbitkan untuk peserta pada kelas pelatihan Anda.
        </Typography>
      </Grid>

      <Grid size={{ xs: 12 }}>
        <TrainerCertificatesView />
      </Grid>
    </Grid>
  )
}

export default TrainerCertificatesPage
