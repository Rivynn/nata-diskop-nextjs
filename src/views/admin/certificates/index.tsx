'use client'

import Alert from '@mui/material/Alert'
import Grid from '@mui/material/Grid2'

import { useCertificate } from '@/hooks/certificate/useCertificate'
import CertificateCards from './CertificateCards'
import CertificateTable from './CertificateTable'

const CertificateList = () => {
  const certificateState = useCertificate()

  return (
    <Grid container spacing={6}>
      {certificateState.error && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            onClose={() => certificateState.setError(null)}
          >
            {certificateState.error}
          </Alert>
        </Grid>
      )}

      {/* Bagian Atas: Kartu Statistik */}
      <Grid size={{ xs: 12 }}>
        <CertificateCards stats={certificateState.stats} />
      </Grid>

      {/* Bagian Bawah: Tabel Data */}
      <Grid size={{ xs: 12 }}>
        <CertificateTable certificateState={certificateState} />
      </Grid>
    </Grid>
  )
}

export default CertificateList
