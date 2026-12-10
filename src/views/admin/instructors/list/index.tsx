'use client'

// MUI Imports
import Grid from '@mui/material/Grid2'

// Hook Imports
import { useInstructors } from '@/hooks/useInstructors'

// Component Imports
import InstructorHeader from './InstructorHeader'
import InstructorCards from './InstructorCards'

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

const Instructors = () => {
  const {
    instructors,
    expertiseCatalog,
    headerStats,
    loading,
    saveExpertises,
    toggleStatus,
    deleteInstructor
  } = useInstructors()

  return (
    <Grid container spacing={6}>
      {/* ----------------------------------------------------------------- */}
      {/* Header */}
      {/* ----------------------------------------------------------------- */}

      <Grid size={{ xs: 12 }}>
        <InstructorHeader
          stats={headerStats}
          loading={loading}
        />
      </Grid>

      {/* ----------------------------------------------------------------- */}
      {/* Instructor Directory */}
      {/* ----------------------------------------------------------------- */}

      <Grid
        size={{ xs: 12 }}
        className='flex flex-col gap-6'
      >
        <InstructorCards
          data={instructors}
          expertiseCatalog={expertiseCatalog}
          skipInitialFetch={!loading}
          onSaveExpertises={saveExpertises}
          onToggleStatus={toggleStatus}
          onDeleteInstructor={deleteInstructor}
        />
      </Grid>
    </Grid>
  )
}

export default Instructors
