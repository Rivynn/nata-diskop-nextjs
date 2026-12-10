'use client'

import Alert from '@mui/material/Alert'
import Grid from '@mui/material/Grid2'

import { useEmployees } from '@/hooks/employee/useEmployees'
import type { EmployeeListItemDTO } from '@/services/employee.service'

import EmployeeListCards from './EmployeeListCards'
import EmployeeListTable from './EmployeeListTable'

type EmployeeListProps = {
  employeeData?: EmployeeListItemDTO[] | null
  onRefresh?: () => Promise<void> | void
}

const EmployeeList = ({ employeeData, onRefresh }: EmployeeListProps) => {
  const { employees, error, refetch } = useEmployees(employeeData)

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
        <EmployeeListCards data={employees} />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <EmployeeListTable tableData={employees} onRefresh={handleRefresh} />
      </Grid>
    </Grid>
  )
}

export default EmployeeList
