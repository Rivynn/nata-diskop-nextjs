'use client'

// MUI Imports
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import type { TrainerHistoryCourseOption } from '@/hooks/trainer/useTrainerHistory'

export type TeachingRecordTypeFilter = '' | 'CLASS' | 'SESSION'
export type TeachingStatusFilter = '' | 'COMPLETED' | 'ONGOING' | 'OPEN' | 'SCHEDULED'

type Props = {
  courseId: string
  recordType: TeachingRecordTypeFilter
  statusFilter: TeachingStatusFilter
  roleFilter: '' | 'HEAD' | 'INSTRUCTOR'
  courses: TrainerHistoryCourseOption[]
  onCourseChange: (val: string) => void
  onRecordTypeChange: (val: TeachingRecordTypeFilter) => void
  onStatusChange: (val: TeachingStatusFilter) => void
  onRoleChange: (val: '' | 'HEAD' | 'INSTRUCTOR') => void
}

const HistoryTableFilters = ({
                               courseId,
                               recordType,
                               statusFilter,
                               roleFilter,
                               courses,
                               onCourseChange,
                               onRecordTypeChange,
                               onStatusChange,
                               onRoleChange
                             }: Props) => {
  return (
    <CardContent>
      <Grid container spacing={6}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CustomTextField
            select
            fullWidth
            id='select-teaching-type'
            value={recordType}
            onChange={e => onRecordTypeChange(e.target.value as TeachingRecordTypeFilter)}
            slotProps={{ select: { displayEmpty: true } }}
          >
            <MenuItem value=''>Kelas & Sesi Mengajar</MenuItem>
            <MenuItem value='CLASS'>Kelas Diampu</MenuItem>
            <MenuItem value='SESSION'>Sesi Mengajar</MenuItem>
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CustomTextField
            select
            fullWidth
            id='select-teaching-course'
            value={courseId}
            onChange={e => onCourseChange(e.target.value)}
            slotProps={{ select: { displayEmpty: true } }}
          >
            <MenuItem value=''>Semua Kelas Pelatihan</MenuItem>
            {courses.map(course => (
              <MenuItem key={course.id} value={course.id}>
                {course.code} — {course.title}
              </MenuItem>
            ))}
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CustomTextField
            select
            fullWidth
            id='select-teaching-status'
            value={statusFilter}
            onChange={e => onStatusChange(e.target.value as TeachingStatusFilter)}
            slotProps={{ select: { displayEmpty: true } }}
          >
            <MenuItem value=''>Semua Status</MenuItem>
            <MenuItem value='COMPLETED'>Selesai</MenuItem>
            <MenuItem value='ONGOING'>Berlangsung</MenuItem>
            <MenuItem value='OPEN'>Dibuka</MenuItem>
            <MenuItem value='SCHEDULED'>Terjadwal</MenuItem>
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CustomTextField
            select
            fullWidth
            id='select-teaching-role'
            value={roleFilter}
            onChange={e => onRoleChange(e.target.value as '' | 'HEAD' | 'INSTRUCTOR')}
            slotProps={{ select: { displayEmpty: true } }}
          >
            <MenuItem value=''>Semua Peran</MenuItem>
            <MenuItem value='HEAD'>Pelatih Utama</MenuItem>
            <MenuItem value='INSTRUCTOR'>Pelatih Pembantu</MenuItem>
          </CustomTextField>
        </Grid>
      </Grid>
    </CardContent>
  )
}

export default HistoryTableFilters
