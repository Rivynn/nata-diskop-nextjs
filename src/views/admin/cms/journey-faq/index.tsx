'use client'

// React Imports
import { useCallback, useEffect, useState, type FormEvent } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import Skeleton from '@mui/material/Skeleton'

// Third-party Imports
import Swal from 'sweetalert2'

// Hook Imports
import { useLandingPageCms } from '@/hooks/useLandingPageCms'

// Type & Data Imports
import {
  DEFAULT_LANDING_DATA,
  mergeLandingData,
  type FaqsCmsData,
  type HowItWorksCmsData,
  type LandingPageFullData,
  type PlatformStatsCmsData
} from '@/views/front-pages/landing-page/defaultLandingData'

// Component Imports
import JourneyStatsCard from './JourneyStatsCard'
import FaqEditorCard from './FaqEditorCard'

type JourneyFaqViewProps = {
  initialData?: Partial<Record<string, unknown>> | null
}

const JourneyFaqView = ({ initialData }: JourneyFaqViewProps) => {
  const { data, loading, saving, error, refetch, saveCms } = useLandingPageCms({ initialData })

  const [howItWorksEnabled, setHowItWorksEnabled] = useState<boolean>(
    DEFAULT_LANDING_DATA.sections.howItWorks
  )
  const [platformStatsEnabled, setPlatformStatsEnabled] = useState<boolean>(
    DEFAULT_LANDING_DATA.sections.platformStats
  )
  const [faqsEnabled, setFaqsEnabled] = useState<boolean>(DEFAULT_LANDING_DATA.sections.faqs)

  const [howItWorks, setHowItWorks] = useState<HowItWorksCmsData>(DEFAULT_LANDING_DATA.howItWorks)
  const [platformStats, setPlatformStats] = useState<PlatformStatsCmsData>(
    DEFAULT_LANDING_DATA.platformStats
  )
  const [faqs, setFaqs] = useState<FaqsCmsData>(DEFAULT_LANDING_DATA.faqs)

  useEffect(() => {
    if (!loading) {
      const merged = mergeLandingData(data)
      setHowItWorksEnabled(merged.sections.howItWorks)
      setPlatformStatsEnabled(merged.sections.platformStats)
      setFaqsEnabled(merged.sections.faqs)
      setHowItWorks(merged.howItWorks)
      setPlatformStats(merged.platformStats)
      setFaqs(merged.faqs)
    }
  }, [data, loading])

  const handleResetDefault = useCallback(async () => {
    const confirm = await Swal.fire({
      title: 'Kembalikan Alur, Statistik & FAQ ke bawaan?',
      text: 'Perubahan belum tersimpan ke database sampai Anda klik Simpan Perubahan.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, reset',
      cancelButtonText: 'Batal',
      reverseButtons: true,
      confirmButtonColor: '#16805A'
    })

    if (!confirm.isConfirmed) return

    setHowItWorksEnabled(DEFAULT_LANDING_DATA.sections.howItWorks)
    setPlatformStatsEnabled(DEFAULT_LANDING_DATA.sections.platformStats)
    setFaqsEnabled(DEFAULT_LANDING_DATA.sections.faqs)
    setHowItWorks(DEFAULT_LANDING_DATA.howItWorks)
    setPlatformStats(DEFAULT_LANDING_DATA.platformStats)
    setFaqs(DEFAULT_LANDING_DATA.faqs)
  }, [])

  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault()

      const base = mergeLandingData(data)
      const payload: LandingPageFullData = {
        ...base,
        sections: {
          ...base.sections,
          howItWorks: howItWorksEnabled,
          platformStats: platformStatsEnabled,
          faqs: faqsEnabled
        },
        howItWorks,
        platformStats,
        faqs
      }

      const result = await saveCms(payload)

      await Swal.fire({
        icon: result.ok ? 'success' : 'error',
        title: result.ok ? 'Tersimpan' : 'Gagal menyimpan',
        text: result.message,
        confirmButtonText: 'OK',
        confirmButtonColor: result.ok ? '#16805A' : '#d32f2f'
      })
    },
    [data, howItWorksEnabled, platformStatsEnabled, faqsEnabled, howItWorks, platformStats, faqs, saveCms]
  )

  if (loading) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={105} />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={320} />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={320} />
        </Grid>
      </Grid>
    )
  }

  return (
    <form onSubmit={handleSubmit}>
      <Grid container spacing={6}>
        {error && (
          <Grid size={{ xs: 12 }}>
            <Alert
              severity='error'
              action={
                <Button color='inherit' size='small' onClick={() => refetch()}>
                  Muat Ulang
                </Button>
              }
            >
              {error}
            </Alert>
          </Grid>
        )}

        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
              <div className='flex flex-col gap-1'>
                <Typography variant='h5' className='font-semibold'>
                  Alur, Statistik & FAQ
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {data.updatedAt
                    ? `Terakhir diperbarui: ${new Date(data.updatedAt).toLocaleString('id-ID')}`
                    : 'Kelola tahapan alur kompetensi, metrik statistik, dan tanya jawab FAQ'}
                </Typography>
              </div>

              <div className='flex flex-wrap items-center gap-3'>
                <Button
                  type='button'
                  color='secondary'
                  variant='tonal'
                  startIcon={<i className='tabler-rotate-clockwise' />}
                  onClick={handleResetDefault}
                  disabled={saving}
                >
                  Reset Bawaan
                </Button>

                <Button
                  type='submit'
                  variant='contained'
                  startIcon={<i className='tabler-device-floppy' />}
                  disabled={saving}
                >
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <JourneyStatsCard
            howItWorks={howItWorks}
            howItWorksEnabled={howItWorksEnabled}
            onToggleHowItWorks={setHowItWorksEnabled}
            onChangeHowItWorks={setHowItWorks}
            platformStats={platformStats}
            platformStatsEnabled={platformStatsEnabled}
            onTogglePlatformStats={setPlatformStatsEnabled}
            onChangePlatformStats={setPlatformStats}
          />
        </Grid>

        <Grid size={{ xs: 12 }}>
          <FaqEditorCard
            faqs={faqs}
            enabled={faqsEnabled}
            onToggleEnabled={setFaqsEnabled}
            onChangeFaqs={setFaqs}
          />
        </Grid>
      </Grid>
    </form>
  )
}

export default JourneyFaqView
