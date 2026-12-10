'use client'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Switch from '@mui/material/Switch'
import FormControlLabel from '@mui/material/FormControlLabel'
import Divider from '@mui/material/Divider'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import type { TrustCmsData } from '@/views/front-pages/landing-page/defaultLandingData'

type TrustCardProps = {
  trust: TrustCmsData
  enabled: boolean
  onToggleEnabled: (checked: boolean) => void
  onChangeTrust: (updater: (prev: TrustCmsData) => TrustCmsData) => void
}

const TrustCard = ({ trust, enabled, onToggleEnabled, onChangeTrust }: TrustCardProps) => {
  const handleAddItem = () => {
    onChangeTrust(prev => ({
      ...prev,
      items: [
        ...prev.items,
        {
          icon: 'tabler-shield-check',
          title: '',
          description: ''
        }
      ]
    }))
  }

  const handleRemoveItem = (index: number) => {
    onChangeTrust(prev => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index)
    }))
  }

  return (
    <Card>
      <CardHeader
        title='Keunggulan / Trust Section'
        subheader='Poin kepercayaan dan kredibilitas platform pelatihan pemerintah'
        action={
          <FormControlLabel
            control={<Switch checked={enabled} onChange={e => onToggleEnabled(e.target.checked)} />}
            label={enabled ? 'Aktif' : 'Nonaktif'}
          />
        }
      />
      <Divider />
      <CardContent className='flex flex-col gap-5'>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Heading Section'
              value={trust.heading}
              onChange={e => onChangeTrust(prev => ({ ...prev, heading: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Subheading Section'
              value={trust.subheading}
              onChange={e => onChangeTrust(prev => ({ ...prev, subheading: e.target.value }))}
            />
          </Grid>
        </Grid>

        <Grid container spacing={4}>
          {trust.items.map((item, idx) => (
            <Grid key={idx} size={{ xs: 12, md: 6 }}>
              <div className='p-4 rounded border flex flex-col gap-3'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-2'>
                    <i className={`${item.icon || 'tabler-rosette'} text-xl text-primary`} />
                    <Typography variant='body2' className='font-medium'>
                      Keunggulan #{idx + 1}
                    </Typography>
                  </div>
                  <IconButton size='small' color='error' onClick={() => handleRemoveItem(idx)}>
                    <i className='tabler-trash' />
                  </IconButton>
                </div>

                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 5 }}>
                    <CustomTextField
                      fullWidth
                      label='Icon (Tabler)'
                      placeholder='tabler-rosette'
                      value={item.icon}
                      onChange={e =>
                        onChangeTrust(prev => {
                          const items = [...prev.items]
                          items[idx] = { ...items[idx], icon: e.target.value }
                          return { ...prev, items }
                        })
                      }
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 7 }}>
                    <CustomTextField
                      fullWidth
                      label='Judul'
                      value={item.title}
                      onChange={e =>
                        onChangeTrust(prev => {
                          const items = [...prev.items]
                          items[idx] = { ...items[idx], title: e.target.value }
                          return { ...prev, items }
                        })
                      }
                    />
                  </Grid>
                </Grid>

                <CustomTextField
                  fullWidth
                  multiline
                  rows={2}
                  label='Deskripsi'
                  value={item.description}
                  onChange={e =>
                    onChangeTrust(prev => {
                      const items = [...prev.items]
                      items[idx] = { ...items[idx], description: e.target.value }
                      return { ...prev, items }
                    })
                  }
                />
              </div>
            </Grid>
          ))}
        </Grid>

        <div>
          <Button variant='tonal' startIcon={<i className='tabler-plus' />} onClick={handleAddItem}>
            Tambah Poin Keunggulan
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default TrustCard
