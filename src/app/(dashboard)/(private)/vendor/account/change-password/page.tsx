import Grid from '@mui/material/Grid2'

import ChangePasswordView from '@/views/account/change-password'

const VendorChangePasswordPage = () => {
  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <ChangePasswordView />
      </Grid>
    </Grid>
  )
}

export default VendorChangePasswordPage
