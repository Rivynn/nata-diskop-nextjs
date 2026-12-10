'use client'

import Grid from '@mui/material/Grid2'

import { useEmployeeForm } from '@/hooks/employee/useEmployeeForm'

import EmployeeFormHeader from './EmployeeFormHeader'
import EmployeeAccount from './EmployeeAccount'
import EmployeeIdentitySection from './EmployeeIdentitySection'
import EmployeeEducationSection from './EmployeeEducationSection'
import EmployeeEmploymentSection from './EmployeeEmploymentSection'
import EmployeeAssignmentSection from './EmployeeAssignmentSection'
import EmployeeDocuments from './EmployeeDocuments'

type Props = {
  mode: 'create' | 'edit'
  employeeId?: string
}

const EmployeeForm = ({ mode, employeeId }: Props) => {
  const form = useEmployeeForm({ mode, employeeId })

  return (
    <Grid container spacing={6}>
      {/* Header */}
      <Grid size={{ xs: 12 }}>
        <EmployeeFormHeader
          mode={mode}
          employeeId={employeeId}
          submitting={form.submitting}
          loadingInitial={form.loadingInitial}
          onSubmit={form.submitForm}
        />
      </Grid>

      {/* Kolom Kiri: Akun, Identitas & Domisili, Pendidikan, Dokumen */}
      <Grid size={{ xs: 12, lg: 8 }}>
        <Grid container spacing={6}>
          <Grid size={{ xs: 12 }}>
            <EmployeeAccount mode={mode} employeeId={employeeId} form={form} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <EmployeeIdentitySection mode={mode} employeeId={employeeId} form={form} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <EmployeeEducationSection mode={mode} employeeId={employeeId} form={form} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <EmployeeDocuments mode={mode} employeeId={employeeId} form={form} />
          </Grid>
        </Grid>
      </Grid>

      {/* Kolom Kanan: Keterikatan & Unit Kerja, Penugasan & Masa Kerja */}
      <Grid size={{ xs: 12, lg: 4 }}>
        <Grid container spacing={6}>
          <Grid size={{ xs: 12 }}>
            <EmployeeEmploymentSection mode={mode} employeeId={employeeId} form={form} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <EmployeeAssignmentSection mode={mode} employeeId={employeeId} form={form} />
          </Grid>
        </Grid>
      </Grid>
    </Grid>
  )
}

export default EmployeeForm
