'use client'

// MUI Imports
import Alert from '@mui/material/Alert'
import Grid from '@mui/material/Grid2'

// Hook & Type Imports
import { useRegistrations } from '@/hooks/registration/useRegistrations'
import type { TrainingRegistrationTableType } from '@/types/apps/registrationTypes'

// Component Imports
import RegistrationListTable from './RegistrationListTable'
import RegistrationListCards from './RegistrationListCards'

const RegistrationList = ({
                            registrationData,
                            onRefresh
                          }: {
  registrationData?: TrainingRegistrationTableType[] | null
  onRefresh?: () => Promise<void> | void
}) => {
  const { registrations, error, refetch, applyDecision } =
    useRegistrations(registrationData)

  const handleRefresh = async () => {
    await refetch()
    await onRefresh?.()
  }

  return (
    <Grid container spacing={6}>
      {error ? (
        <Grid size={{ xs: 12 }}>
          <Alert severity='error'>{error}</Alert>
        </Grid>
      ) : null}

      <Grid size={{ xs: 12 }}>
        <RegistrationListCards registrationData={registrations} />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <RegistrationListTable
          tableData={registrations}
          onApplyDecision={applyDecision}
          onRefresh={handleRefresh}
        />
      </Grid>
    </Grid>
  )
}

export default RegistrationList
