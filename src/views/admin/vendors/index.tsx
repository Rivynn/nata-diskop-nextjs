'use client'

// MUI Imports
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid2'

// Hook Imports
import { useVendors } from '@/hooks/useVendors'

// Component Imports
import VendorCards from './VendorCards'
import VendorTable from './VendorTable'

const VendorList = () => {
  const {
    vendors,
    loading,
    submitting,
    error,
    refetch,
    createVendor,
    updateVendor,
    deleteVendor
  } = useVendors()

  return (
    <Grid container spacing={6}>
      {error && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            action={
              <Button color='inherit' size='small' onClick={() => refetch()}>
                Muat Ulang
              </Button>
            }
          >
            {error}
          </Alert>
        </Grid>
      )}

      <Grid size={{ xs: 12 }}>
        <VendorCards data={vendors} loading={loading} />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <VendorTable
          data={vendors}
          loading={loading}
          submitting={submitting}
          onCreateVendor={createVendor}
          onUpdateVendor={updateVendor}
          onDeleteVendor={deleteVendor}
        />
      </Grid>
    </Grid>
  )
}

export default VendorList
