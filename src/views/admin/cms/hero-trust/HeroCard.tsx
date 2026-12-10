'use client'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Switch from '@mui/material/Switch'
import FormControlLabel from '@mui/material/FormControlLabel'
import Divider from '@mui/material/Divider'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import type { HeroCmsData } from '@/views/front-pages/landing-page/defaultLandingData'

type HeroCardProps = {
  hero: HeroCmsData
  enabled: boolean
  onToggleEnabled: (checked: boolean) => void
  onChangeHero: (updater: (prev: HeroCmsData) => HeroCmsData) => void
}

const HeroCard = ({ hero, enabled, onToggleEnabled, onChangeHero }: HeroCardProps) => {
  return (
    <Card>
      <CardHeader
        title='Hero Section'
        subheader='Konten utama, tombol ajakan (CTA), serta aset visual pada bagian atas landing page'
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
              label='Judul Baris 1'
              value={hero.titleLine1}
              onChange={e => onChangeHero(prev => ({ ...prev, titleLine1: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Judul Highlight'
              value={hero.titleHighlight}
              onChange={e => onChangeHero(prev => ({ ...prev, titleHighlight: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              rows={3}
              label='Deskripsi Utama'
              value={hero.description}
              onChange={e => onChangeHero(prev => ({ ...prev, description: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <CustomTextField
              fullWidth
              label='Helper Text'
              value={hero.helperText}
              onChange={e => onChangeHero(prev => ({ ...prev, helperText: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <CustomTextField
              fullWidth
              label='Label CTA'
              value={hero.ctaLabel}
              onChange={e => onChangeHero(prev => ({ ...prev, ctaLabel: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <CustomTextField
              fullWidth
              label='URL CTA'
              value={hero.ctaHref}
              onChange={e => onChangeHero(prev => ({ ...prev, ctaHref: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <CustomTextField
              fullWidth
              label='URL Pratinjau'
              value={hero.previewHref}
              onChange={e => onChangeHero(prev => ({ ...prev, previewHref: e.target.value }))}
            />
          </Grid>
        </Grid>

        <Divider />

        <Grid container spacing={4}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Gambar Dashboard (Light)'
              value={hero.dashboardImageLight}
              onChange={e => onChangeHero(prev => ({ ...prev, dashboardImageLight: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Gambar Dashboard (Dark)'
              value={hero.dashboardImageDark}
              onChange={e => onChangeHero(prev => ({ ...prev, dashboardImageDark: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Gambar Elemen (Light)'
              value={hero.elementsImageLight}
              onChange={e => onChangeHero(prev => ({ ...prev, elementsImageLight: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Gambar Elemen (Dark)'
              value={hero.elementsImageDark}
              onChange={e => onChangeHero(prev => ({ ...prev, elementsImageDark: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Background Hero (Light)'
              value={hero.heroBgLight}
              onChange={e => onChangeHero(prev => ({ ...prev, heroBgLight: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Background Hero (Dark)'
              value={hero.heroBgDark}
              onChange={e => onChangeHero(prev => ({ ...prev, heroBgDark: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={hero.enableParallax}
                  onChange={e => onChangeHero(prev => ({ ...prev, enableParallax: e.target.checked }))}
                />
              }
              label='Aktifkan efek parallax pada hero'
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default HeroCard
