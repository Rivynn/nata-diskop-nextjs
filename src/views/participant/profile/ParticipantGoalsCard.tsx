'use client'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Grid from '@mui/material/Grid2'
import InputAdornment from '@mui/material/InputAdornment'

import CustomTextField from '@core/components/mui/TextField'
import type { UseParticipantProfileFormReturn } from '@/hooks/participant/useParticipantProfileForm'

type Props = {
  form: UseParticipantProfileFormReturn
}

const ParticipantGoalsCard = ({ form }: Props) => {
  const { values, updateField } = form

  return (
    <Card>
      <CardHeader
        title='Minat & Tujuan Pelatihan'
        subheader='Ceritakan bidang minat, tujuan mengikuti pelatihan, serta motivasi kamu.'
      />

      <CardContent>
        <Grid container spacing={6}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Bidang Minat Pelatihan'
              placeholder='Contoh: Digital Marketing, Pengolahan Pangan, Keuangan Usaha'
              value={values.interest}
              onChange={event => updateField('interest', event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-sparkles' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Tujuan Mengikuti Pelatihan'
              placeholder='Contoh: Meningkatkan omzet usaha atau kesiapan kerja'
              value={values.purpose}
              onChange={event => updateField('purpose', event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-target' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              minRows={3}
              label='Motivasi Mengikuti Pelatihan'
              placeholder='Jelaskan alasan dan harapan kamu mengikuti program pelatihan ini...'
              value={values.motivation}
              onChange={event => updateField('motivation', event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment
                      position='start'
                      sx={{ alignSelf: 'flex-start', mt: 1 }}
                    >
                      <i className='tabler-bulb' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              minRows={2}
              label='Catatan Tambahan'
              placeholder='Opsional: kebutuhan khusus, ketersediaan waktu, atau catatan lainnya...'
              value={values.notes}
              onChange={event => updateField('notes', event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment
                      position='start'
                      sx={{ alignSelf: 'flex-start', mt: 1 }}
                    >
                      <i className='tabler-notes' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default ParticipantGoalsCard
