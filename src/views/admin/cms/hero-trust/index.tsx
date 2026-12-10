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
  type HeroCmsData,
  type LandingPageFullData,
  type TrustCmsData
} from '@/views/front-pages/landing-page/defaultLandingData'

// Component Imports
import HeroCard from './HeroCard'
import TrustCard from './TrustCard'

type HeroTrustViewProps = {
  initialData?: Partial<Record<string, unknown>> | null
}

const HeroTrustView = ({ initialData }: HeroTrustViewProps) => {
  const { data, loading, saving, error, refetch, saveCms } = useLandingPageCms({ initialData })

  const [heroEnabled, setHeroEnabled] = useState<boolean>(DEFAULT_LANDING_DATA.sections.hero)
  const [trustEnabled, setTrustEnabled] = useState<boolean>(DEFAULT_LANDING_DATA.sections.trust)
  const [hero, setHero] = useState<HeroCmsData>(DEFAULT_LANDING_DATA.hero)
  const [trust, setTrust] = useState<TrustCmsData>(DEFAULT_LANDING_DATA.trust)

  useEffect(() => {
    if (!loading) {
      const merged = mergeLandingData(data)
      setHeroEnabled(merged.sections.hero)
      setTrustEnabled(merged.sections.trust)
      setHero(merged.hero)
      setTrust(merged.trust)
    }
  }, [data, loading])

  const handleChangeHero = useCallback((updater: (prev: HeroCmsData) => HeroCmsData) => {
    setHero(prev => updater(prev))
  }, [])

  const handleChangeTrust = useCallback((updater: (prev: TrustCmsData) => TrustCmsData) => {
    setTrust(prev => updater(prev))
  }, [])

  const handleResetDefault = useCallback(async () => {
    const confirm = await Swal.fire({
      title: 'Kembalikan Hero & Keunggulan ke bawaan?',
      text: 'Perubahan belum tersimpan ke database sampai Anda klik Simpan Perubahan.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, reset',
      cancelButtonText: 'Batal',
      reverseButtons: true,
      confirmButtonColor: '#16805A'
    })

    if (!confirm.isConfirmed) return

    setHeroEnabled(DEFAULT_LANDING_DATA.sections.hero)
    setTrustEnabled(DEFAULT_LANDING_DATA.sections.trust)
    setHero(DEFAULT_LANDING_DATA.hero)
    setTrust(DEFAULT_LANDING_DATA.trust)
  }, [])

  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault()

      const base = mergeLandingData(data)
      const payload: LandingPageFullData = {
        ...base,
        sections: {
          ...base.sections,
          hero: heroEnabled,
          trust: trustEnabled
        },
        hero,
        trust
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
    [data, heroEnabled, trustEnabled, hero, trust, saveCms]
  )

  if (loading) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={105} />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={340} />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={300} />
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
                  Hero & Keunggulan
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {data.updatedAt
                    ? `Terakhir diperbarui: ${new Date(data.updatedAt).toLocaleString('id-ID')}`
                    : 'Kelola bagian Hero dan Keunggulan pada landing page'}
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
          <HeroCard
            hero={hero}
            enabled={heroEnabled}
            onToggleEnabled={setHeroEnabled}
            onChangeHero={handleChangeHero}
          />
        </Grid>

        <Grid size={{ xs: 12 }}>
          <TrustCard
            trust={trust}
            enabled={trustEnabled}
            onToggleEnabled={setTrustEnabled}
            onChangeTrust={handleChangeTrust}
          />
        </Grid>
      </Grid>
    </form>
  )
}

export default HeroTrustView
