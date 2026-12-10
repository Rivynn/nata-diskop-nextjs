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
import type { FaqsCmsData } from '@/views/front-pages/landing-page/defaultLandingData'

type FaqEditorCardProps = {
  faqs: FaqsCmsData
  enabled: boolean
  onToggleEnabled: (checked: boolean) => void
  onChangeFaqs: (updater: (prev: FaqsCmsData) => FaqsCmsData) => void
}

const FaqEditorCard = ({
                         faqs,
                         enabled,
                         onToggleEnabled,
                         onChangeFaqs
                       }: FaqEditorCardProps) => {
  const handleAddFaq = () => {
    onChangeFaqs(prev => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `panel-${Date.now()}`,
          question: '',
          answer: '',
          active: false
        }
      ]
    }))
  }

  const handleRemoveFaq = (index: number) => {
    onChangeFaqs(prev => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index)
    }))
  }

  const handleSetDefaultExpanded = (index: number) => {
    onChangeFaqs(prev => ({
      ...prev,
      items: prev.items.map((item, idx) => ({
        ...item,
        active: idx === index
      }))
    }))
  }

  return (
    <Card>
      <CardHeader
        title='Pertanyaan Umum (FAQ)'
        subheader='Kelola header FAQ, ilustrasi, serta daftar pertanyaan dan jawaban'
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
          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              fullWidth
              label='Badge'
              value={faqs.badge}
              onChange={e => onChangeFaqs(prev => ({ ...prev, badge: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              fullWidth
              label='Heading Prefix'
              value={faqs.headingPrefix}
              onChange={e => onChangeFaqs(prev => ({ ...prev, headingPrefix: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              fullWidth
              label='Heading Highlight'
              value={faqs.headingHighlight}
              onChange={e =>
                onChangeFaqs(prev => ({ ...prev, headingHighlight: e.target.value }))
              }
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 7 }}>
            <CustomTextField
              fullWidth
              multiline
              rows={2}
              label='Subheading'
              value={faqs.subheading}
              onChange={e => onChangeFaqs(prev => ({ ...prev, subheading: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 5 }}>
            <CustomTextField
              fullWidth
              label='Path Ilustrasi FAQ'
              value={faqs.illustrationImage}
              onChange={e =>
                onChangeFaqs(prev => ({ ...prev, illustrationImage: e.target.value }))
              }
            />
          </Grid>
        </Grid>

        <div className='flex flex-col gap-4'>
          {faqs.items.map((item, idx) => (
            <div key={item.id || idx} className='p-4 rounded border flex flex-col gap-3'>
              <div className='flex items-center justify-between gap-2 flex-wrap'>
                <Typography variant='body2' className='font-medium'>
                  Pertanyaan #{idx + 1}
                </Typography>

                <div className='flex items-center gap-2'>
                  <FormControlLabel
                    control={
                      <Switch
                        size='small'
                        checked={Boolean(item.active)}
                        onChange={() => handleSetDefaultExpanded(idx)}
                      />
                    }
                    label='Terbuka awal'
                  />

                  <IconButton
                    size='small'
                    color='error'
                    onClick={() => handleRemoveFaq(idx)}
                  >
                    <i className='tabler-trash' />
                  </IconButton>
                </div>
              </div>

              <CustomTextField
                fullWidth
                label='Pertanyaan'
                value={item.question}
                onChange={e =>
                  onChangeFaqs(prev => {
                    const items = [...prev.items]
                    items[idx] = { ...items[idx], question: e.target.value }
                    return { ...prev, items }
                  })
                }
              />

              <CustomTextField
                fullWidth
                multiline
                rows={3}
                label='Jawaban'
                value={item.answer}
                onChange={e =>
                  onChangeFaqs(prev => {
                    const items = [...prev.items]
                    items[idx] = { ...items[idx], answer: e.target.value }
                    return { ...prev, items }
                  })
                }
              />
            </div>
          ))}
        </div>

        <div>
          <Button variant='tonal' startIcon={<i className='tabler-plus' />} onClick={handleAddFaq}>
            Tambah Item FAQ
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default FaqEditorCard
