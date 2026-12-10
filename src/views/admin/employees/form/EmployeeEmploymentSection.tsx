'use client'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'
import Switch from '@mui/material/Switch'
import FormControlLabel from '@mui/material/FormControlLabel'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'

type Props = {
  mode: 'create' | 'edit'
  employeeId?: string
  form: any
}

const EmployeeEmploymentSection = ({ mode, form }: Props) => {
  const { values, updateField } = form

  return (
    <Card>
      <CardHeader
        title='Keterikatan & Unit Kerja'
        subheader={
          mode === 'edit'
            ? 'Atur bidang, unit kerja, pangkat/golongan, dan status aktif.'
            : 'Tentukan bidang, unit kerja, pangkat/golongan, dan status aktif.'
        }
      />

      <CardContent>
        <Grid container spacing={5}>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              label='Bidang / Departemen (Opsional)'
              placeholder='Bidang Pemberdayaan Usaha Mikro'
              value={values.department}
              helperText='Bidang atau departemen tempat pegawai terikat.'
              onChange={e => updateField('department', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              label='Unit Kerja (Opsional)'
              placeholder='Seksi Pengembangan SDM'
              value={values.workUnit}
              helperText='Unit kerja spesifik di lingkungan instansi.'
              onChange={e => updateField('workUnit', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Pangkat (Opsional)'
              placeholder='Penata Muda Tk. I'
              value={values.rank}
              onChange={e => updateField('rank', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Golongan / Grade (Opsional)'
              placeholder='III/b'
              value={values.grade}
              onChange={e => updateField('grade', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <CustomTextField
              select
              fullWidth
              label='Status Kepegawaian'
              value={values.employmentStatus}
              helperText='Status keterikatan pegawai saat ini.'
              onChange={e => updateField('employmentStatus', e.target.value)}
            >
              <MenuItem value='ACTIVE'>Aktif</MenuItem>
              <MenuItem value='INACTIVE'>Nonaktif</MenuItem>
              <MenuItem value='ON_LEAVE'>Cuti</MenuItem>
              <MenuItem value='RESIGNED'>Mengundurkan Diri</MenuItem>
              <MenuItem value='RETIRED'>Pensiun</MenuItem>
            </CustomTextField>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <div className='flex items-center justify-between p-3 rounded-lg border border-divider'>
              <div>
                <Typography variant='body2' className='font-medium'>
                  Status Aktif Sistem
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Pegawai aktif dapat mengakses sistem sesuai hak akses.
                </Typography>
              </div>
              <FormControlLabel
                sx={{ margin: 0 }}
                control={
                  <Switch
                    checked={Boolean(values.isActive)}
                    onChange={e => updateField('isActive', e.target.checked)}
                  />
                }
                label=''
              />
            </div>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default EmployeeEmploymentSection
