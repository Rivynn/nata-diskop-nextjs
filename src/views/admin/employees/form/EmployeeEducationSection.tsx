'use client'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'
import InputAdornment from '@mui/material/InputAdornment'

import CustomTextField from '@core/components/mui/TextField'

type Props = {
  mode: 'create' | 'edit'
  employeeId?: string
  form: any
}

const EmployeeEducationSection = ({ mode, form }: Props) => {
  const { values, errors, updateField, validateField } = form

  return (
    <Card>
      <CardHeader
        title='Profil Pendidikan'
        subheader={
          mode === 'edit'
            ? 'Perbarui riwayat pendidikan terakhir pegawai.'
            : 'Lengkapi riwayat pendidikan terakhir pegawai.'
        }
      />

      <CardContent>
        <Grid container spacing={5}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label='Pendidikan Terakhir (Opsional)'
              value={values.education}
              helperText='Pendidikan formal terakhir.'
              onChange={e => updateField('education', e.target.value)}
            >
              <MenuItem value=''>Pilih pendidikan</MenuItem>
              <MenuItem value='SMA'>SMA / Sederajat</MenuItem>
              <MenuItem value='D1'>Diploma (D1)</MenuItem>
              <MenuItem value='D2'>Diploma (D2)</MenuItem>
              <MenuItem value='D3'>Diploma (D3)</MenuItem>
              <MenuItem value='D4'>Diploma (D4)</MenuItem>
              <MenuItem value='S1'>Sarjana (S1)</MenuItem>
              <MenuItem value='S2'>Magister (S2)</MenuItem>
              <MenuItem value='S3'>Doktor (S3)</MenuItem>
            </CustomTextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Institusi Pendidikan (Opsional)'
              placeholder='Universitas Lambung Mangkurat'
              value={values.institution}
              helperText='Sekolah, kampus, atau lembaga pendidikan terakhir.'
              onChange={e => updateField('institution', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Program Studi / Jurusan (Opsional)'
              placeholder='Teknik Informatika'
              value={values.major}
              onChange={e => updateField('major', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Tahun Lulus (Opsional)'
              placeholder='2024'
              value={values.graduationYear}
              error={Boolean(errors.graduationYear)}
              helperText={errors.graduationYear || 'Contoh: 2024.'}
              onChange={e =>
                updateField(
                  'graduationYear',
                  e.target.value.replace(/\D/g, '').slice(0, 4)
                )
              }
              onBlur={() => validateField('graduationYear', values.graduationYear)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-calendar' />
                    </InputAdornment>
                  )
                },
                htmlInput: { inputMode: 'numeric', maxLength: 4 }
              }}
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default EmployeeEducationSection
