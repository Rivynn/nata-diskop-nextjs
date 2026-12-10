'use client'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type { UseInstructorFormReturn } from '@/hooks/instructor/useInstructorForm'

type Props = {
  form: UseInstructorFormReturn
}

const InstructorProfileBio = ({ form }: Props) => {
  const { values, errors, updateField } = form

  return (
    <Card>
      <CardHeader
        title='Deskripsi & Biografi Pelatih'
        subheader='Ringkasan promosi, biografi lengkap, dan status verifikasi pelatih'
        action={
          <FormControlLabel
            control={
              <Switch
                checked={values.isVerified}
                onChange={e => updateField('isVerified', e.target.checked)}
                color='success'
              />
            }
            label={
              <Typography variant='body2' className='font-medium'>
                {values.isVerified ? 'Terverifikasi' : 'Belum Terverifikasi'}
              </Typography>
            }
          />
        }
      />

      <CardContent>
        <Grid container spacing={5}>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              minRows={2}
              label='Deskripsi Singkat (Promosi)'
              placeholder='Tuliskan ringkasan singkat nilai tambah, pengalaman praktik, dan fokus materi pelatihan...'
              value={values.description}
              error={Boolean(errors.description)}
              helperText={
                errors.description ??
                'Ditampilkan sebagai ringkasan promosi singkat pelatih.'
              }
              onChange={e => updateField('description', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              minRows={4}
              label='Biografi Lengkap Pelatih'
              placeholder='Ceritakan latar belakang pendidikan, pengalaman mengajar/industri, sertifikasi, dan pencapaian...'
              value={values.bio}
              error={Boolean(errors.bio)}
              helperText={
                errors.bio ?? 'Narasi biografi lengkap untuk profil pelatih.'
              }
              onChange={e => updateField('bio', e.target.value)}
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default InstructorProfileBio
