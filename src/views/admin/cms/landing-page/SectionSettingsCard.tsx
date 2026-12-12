'use client'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import type { LandingPageFullData } from '@/views/front-pages/landing-page/defaultLandingData'

type SectionKey = keyof LandingPageFullData['sections']

const SECTION_TOGGLE_ITEMS: { key: SectionKey; label: string; description: string }[] = [
  { key: 'hero', label: 'Hero Section', description: 'Banner utama, judul, CTA & visual' },
  { key: 'trust', label: 'Keunggulan (Trust)', description: '4 poin kredibilitas platform' },
  { key: 'featuredTraining', label: 'Pelatihan Pilihan', description: '6 kategori kompetensi utama' },
  { key: 'promotion', label: 'Promosi Pelatihan', description: 'Carousel program pelatihan aktif' },
  { key: 'howItWorks', label: 'Alur Kompetensi', description: '5 langkah perjalanan peserta' },
  { key: 'platformStats', label: 'Statistik Platform', description: '4 metrik ringkas capaian' },
  { key: 'faqs', label: 'Pertanyaan Umum (FAQ)', description: 'Daftar tanya jawab accordion' },
  { key: 'contactUs', label: 'Hubungi Kami (Contact Us)', description: 'Kontak dinas & form pesan masuk' },
  {
    key: 'mobileApps',
    label: 'Aplikasi Mobile (NataTa & NataTih)',
    description: 'Showcase promosi & link unduh langsung NataTa / NataTih'
  }
]

type SectionSettingsCardProps = {
  formData: LandingPageFullData
  onChangeMeta: (field: 'pageTitle' | 'metaDescription', value: string) => void
  onToggleSection: (key: SectionKey, checked: boolean) => void
}

const SectionSettingsCard = ({
                               formData,
                               onChangeMeta,
                               onToggleSection
                             }: SectionSettingsCardProps) => {
  return (
    <Card>
      <CardHeader
        title='Pengaturan Halaman & Section'
        subheader='Atur judul SEO halaman depan serta aktif/nonaktif tiap blok section'
      />
      <Divider />
      <CardContent className='flex flex-col gap-6'>
        <Grid container spacing={5}>
          <Grid size={{ xs: 12, md: 6 }}>
            <CustomTextField
              fullWidth
              label='Judul Halaman (Page Title)'
              value={formData.pageTitle}
              onChange={e => onChangeMeta('pageTitle', e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <CustomTextField
              fullWidth
              label='Deskripsi Meta (Meta Description)'
              value={formData.metaDescription}
              onChange={e => onChangeMeta('metaDescription', e.target.value)}
            />
          </Grid>
        </Grid>

        <Divider />

        <Grid container spacing={4}>
          {SECTION_TOGGLE_ITEMS.map(item => {
            const active = formData.sections[item.key]

            return (
              <Grid key={item.key} size={{ xs: 12, sm: 6, lg: 3 }}>
                <div className='flex items-center justify-between gap-3 p-3.5 rounded border h-full'>
                  <div className='flex flex-col gap-0.5 min-is-0'>
                    <Typography variant='body2' color='text.primary' className='font-medium'>
                      {item.label}
                    </Typography>
                    <Typography variant='caption' color='text.secondary' className='line-clamp-2'>
                      {item.description}
                    </Typography>
                  </div>

                  <Switch
                    checked={active}
                    onChange={e => onToggleSection(item.key, e.target.checked)}
                  />
                </div>
              </Grid>
            )
          })}
        </Grid>
      </CardContent>
    </Card>
  )
}

export default SectionSettingsCard
