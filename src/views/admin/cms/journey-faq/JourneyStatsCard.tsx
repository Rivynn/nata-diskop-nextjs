'use client'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Switch from '@mui/material/Switch'
import FormControlLabel from '@mui/material/FormControlLabel'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import MenuItem from '@mui/material/MenuItem'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import type {
  HowItWorksCmsData,
  PlatformStatsCmsData
} from '@/views/front-pages/landing-page/defaultLandingData'

type JourneyStatsCardProps = {
  howItWorks: HowItWorksCmsData
  howItWorksEnabled: boolean
  onToggleHowItWorks: (checked: boolean) => void
  onChangeHowItWorks: (updater: (prev: HowItWorksCmsData) => HowItWorksCmsData) => void
  platformStats: PlatformStatsCmsData
  platformStatsEnabled: boolean
  onTogglePlatformStats: (checked: boolean) => void
  onChangePlatformStats: (updater: (prev: PlatformStatsCmsData) => PlatformStatsCmsData) => void
}

const STAT_TONES: PlatformStatsCmsData['items'][number]['tone'][] = [
  'primary',
  'success',
  'info',
  'warning'
]

const JourneyStatsCard = ({
                            howItWorks,
                            howItWorksEnabled,
                            onToggleHowItWorks,
                            onChangeHowItWorks,
                            platformStats,
                            platformStatsEnabled,
                            onTogglePlatformStats,
                            onChangePlatformStats
                          }: JourneyStatsCardProps) => {
  return (
    <div className='flex flex-col gap-6'>
      {/* Alur Kompetensi (How It Works) */}
      <Card>
        <CardHeader
          title='Alur Kompetensi (How It Works)'
          subheader='Tahapan perjalanan peserta mulai dari menemukan pelatihan hingga bersertifikat'
          action={
            <FormControlLabel
              control={
                <Switch
                  checked={howItWorksEnabled}
                  onChange={e => onToggleHowItWorks(e.target.checked)}
                />
              }
              label={howItWorksEnabled ? 'Aktif' : 'Nonaktif'}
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
                value={howItWorks.badge}
                onChange={e => onChangeHowItWorks(prev => ({ ...prev, badge: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Heading Highlight'
                value={howItWorks.headingHighlight}
                onChange={e =>
                  onChangeHowItWorks(prev => ({ ...prev, headingHighlight: e.target.value }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Heading Suffix'
                value={howItWorks.headingSuffix}
                onChange={e =>
                  onChangeHowItWorks(prev => ({ ...prev, headingSuffix: e.target.value }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <CustomTextField
                fullWidth
                multiline
                rows={2}
                label='Subheading'
                value={howItWorks.subheading}
                onChange={e =>
                  onChangeHowItWorks(prev => ({ ...prev, subheading: e.target.value }))
                }
              />
            </Grid>
          </Grid>

          <Grid container spacing={4}>
            {howItWorks.steps.map((step, idx) => (
              <Grid key={step.number || idx} size={{ xs: 12, sm: 6, lg: 4 }}>
                <div className='p-4 rounded border flex flex-col gap-3 h-full'>
                  <Typography variant='body2' className='font-medium'>
                    Langkah #{step.number || String(idx + 1).padStart(2, '0')}
                  </Typography>

                  <Grid container spacing={3}>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <CustomTextField
                        fullWidth
                        label='Nomor'
                        value={step.number}
                        onChange={e =>
                          onChangeHowItWorks(prev => {
                            const steps = [...prev.steps]
                            steps[idx] = { ...steps[idx], number: e.target.value }
                            return { ...prev, steps }
                          })
                        }
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 8 }}>
                      <CustomTextField
                        fullWidth
                        label='Judul Langkah'
                        value={step.title}
                        onChange={e =>
                          onChangeHowItWorks(prev => {
                            const steps = [...prev.steps]
                            steps[idx] = { ...steps[idx], title: e.target.value }
                            return { ...prev, steps }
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
                    value={step.description}
                    onChange={e =>
                      onChangeHowItWorks(prev => {
                        const steps = [...prev.steps]
                        steps[idx] = { ...steps[idx], description: e.target.value }
                        return { ...prev, steps }
                      })
                    }
                  />
                </div>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* Statistik Platform */}
      <Card>
        <CardHeader
          title='Statistik Platform'
          subheader='Angka ringkas peserta, program pelatihan, sertifikat, dan tingkat penyelesaian'
          action={
            <FormControlLabel
              control={
                <Switch
                  checked={platformStatsEnabled}
                  onChange={e => onTogglePlatformStats(e.target.checked)}
                />
              }
              label={platformStatsEnabled ? 'Aktif' : 'Nonaktif'}
            />
          }
        />
        <Divider />
        <CardContent>
          <Grid container spacing={4}>
            {platformStats.items.map((stat, idx) => (
              <Grid key={idx} size={{ xs: 12, sm: 6, lg: 3 }}>
                <div className='p-4 rounded border flex flex-col gap-3'>
                  <Typography variant='body2' className='font-medium'>
                    Statistik #{idx + 1}
                  </Typography>

                  <CustomTextField
                    fullWidth
                    label='Judul'
                    value={stat.title}
                    onChange={e =>
                      onChangePlatformStats(prev => {
                        const items = [...prev.items]
                        items[idx] = { ...items[idx], title: e.target.value }
                        return { ...prev, items }
                      })
                    }
                  />

                  <CustomTextField
                    fullWidth
                    label='Nilai Tampil'
                    value={stat.value}
                    onChange={e =>
                      onChangePlatformStats(prev => {
                        const items = [...prev.items]
                        items[idx] = { ...items[idx], value: e.target.value }
                        return { ...prev, items }
                      })
                    }
                  />

                  <CustomTextField
                    select
                    fullWidth
                    label='Warna Aksen'
                    value={stat.tone}
                    onChange={e =>
                      onChangePlatformStats(prev => {
                        const items = [...prev.items]
                        items[idx] = {
                          ...items[idx],
                          tone: e.target.value as PlatformStatsCmsData['items'][number]['tone']
                        }
                        return { ...prev, items }
                      })
                    }
                  >
                    {STAT_TONES.map(tone => (
                      <MenuItem key={tone} value={tone}>
                        {tone}
                      </MenuItem>
                    ))}
                  </CustomTextField>
                </div>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>
    </div>
  )
}

export default JourneyStatsCard
