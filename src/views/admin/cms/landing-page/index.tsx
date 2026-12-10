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
  type LandingPageFullData
} from '@/views/front-pages/landing-page/defaultLandingData'

// Component Imports
import SectionSettingsCard from './SectionSettingsCard'
import SectionEditors from './SectionEditors'

type LandingPageCmsViewProps = {
  initialData?: Partial<Record<string, unknown>> | null
}

const LandingPageCmsView = ({ initialData }: LandingPageCmsViewProps) => {
  const { data, loading, saving, error, refetch, saveCms } = useLandingPageCms({ initialData })

  const [formData, setFormData] = useState<LandingPageFullData>(() =>
    initialData ? mergeLandingData(initialData) : DEFAULT_LANDING_DATA
  )

  useEffect(() => {
    if (!loading) {
      setFormData(mergeLandingData(data))
    }
  }, [data, loading])

  const handleChangeMeta = useCallback(
    (field: 'pageTitle' | 'metaDescription', value: string) => {
      setFormData(prev => ({ ...prev, [field]: value }))
    },
    []
  )

  const handleToggleSection = useCallback(
    (key: keyof LandingPageFullData['sections'], checked: boolean) => {
      setFormData(prev => ({
        ...prev,
        sections: {
          ...prev.sections,
          [key]: checked
        }
      }))
    },
    []
  )

  const handleResetDefault = useCallback(async () => {
    const confirm = await Swal.fire({
      title: 'Kembalikan ke pengaturan bawaan?',
      text: 'Perubahan belum tersimpan ke database sampai Anda klik Simpan Perubahan.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, reset form',
      cancelButtonText: 'Batal',
      reverseButtons: true,
      confirmButtonColor: '#16805A'
    })

    if (!confirm.isConfirmed) return

    setFormData(DEFAULT_LANDING_DATA)
  }, [])

  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault()

      const result = await saveCms(formData)

      await Swal.fire({
        icon: result.ok ? 'success' : 'error',
        title: result.ok ? 'Tersimpan' : 'Gagal menyimpan',
        text: result.message,
        confirmButtonText: 'OK',
        confirmButtonColor: result.ok ? '#16805A' : '#d32f2f'
      })
    },
    [formData, saveCms]
  )

  if (loading) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={110} />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={260} />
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
                  CMS Landing Page
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {data.updatedAt
                    ? `Terakhir diperbarui: ${new Date(data.updatedAt).toLocaleString('id-ID')}`
                    : 'Menggunakan konfigurasi bawaan / belum tersimpan ke database'}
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
          <SectionSettingsCard
            formData={formData}
            onChangeMeta={handleChangeMeta}
            onToggleSection={handleToggleSection}
          />
        </Grid>

        <Grid size={{ xs: 12 }}>
          <SectionEditors formData={formData} onChange={setFormData} />
        </Grid>
      </Grid>
    </form>
  )
}

export default LandingPageCmsView
