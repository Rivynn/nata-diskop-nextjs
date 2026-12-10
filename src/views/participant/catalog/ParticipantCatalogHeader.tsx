'use client'

import Link from 'next/link'

import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Chip from '@mui/material/Chip'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

import classnames from 'classnames'

import CustomIconButton from '@core/components/mui/IconButton'
import CustomTextField from '@core/components/mui/TextField'
import { useImageVariant } from '@core/hooks/useImageVariant'
import type { Mode } from '@core/types'

type Props = {
  mode: Mode
  searchValue: string
  setSearchValue: (value: string) => void
  totalCount: number
  openCount: number
  enrolledCount: number
  onRefresh?: () => void
  loading?: boolean
}

const ParticipantCatalogHeader = ({
                                    mode,
                                    searchValue,
                                    setSearchValue,
                                    totalCount,
                                    openCount,
                                    enrolledCount,
                                    onRefresh,
                                    loading = false
                                  }: Props) => {
  const theme = useTheme()

  const lightIllustration = '/images/apps/academy/hand-with-bulb-light.png'
  const darkIllustration = '/images/apps/academy/hand-with-bulb-dark.png'
  const leftIllustration = useImageVariant(mode, lightIllustration, darkIllustration)

  return (
    <Card className='relative flex justify-center overflow-hidden'>
      <img
        src={leftIllustration}
        alt=''
        aria-hidden='true'
        className='absolute start-8 top-8 max-is-[100px] max-md:hidden'
      />

      <div className='flex w-full flex-col items-center gap-4 px-5 py-9 md:is-3/4 md:py-10'>
        <div className='flex flex-col items-center gap-2 text-center'>
          <Typography variant='h4'>
            Katalog & <span className='text-primary'>Cari Pelatihan</span>
          </Typography>

          <Typography color='text.secondary' className='max-w-[580px]'>
            Temukan seluruh program pelatihan yang tersedia, cek jadwal serta kuota kelas, dan
            daftarkan diri sesuai bidang kompetensi kamu.
          </Typography>

          <div className='mt-1 flex flex-wrap items-center justify-center gap-2'>
            <Chip
              size='small'
              variant='tonal'
              color='primary'
              icon={<i className='tabler-books' />}
              label={`${totalCount} Pelatihan`}
            />
            <Chip
              size='small'
              variant='tonal'
              color='success'
              icon={<i className='tabler-door-open' />}
              label={`${openCount} Dibuka`}
            />
            <Chip
              size='small'
              variant='tonal'
              color='info'
              icon={<i className='tabler-user-check' />}
              label={`${enrolledCount} Terdaftar`}
            />
          </div>
        </div>

        <div className='flex w-full flex-wrap items-center justify-center gap-3'>
          <div className='flex items-center gap-2 max-sm:w-full sm:is-[340px]'>
            <CustomTextField
              fullWidth
              placeholder='Cari judul, kode, kategori, atau pelatih...'
              value={searchValue}
              onChange={e => setSearchValue(e.target.value)}
            />

            {searchValue.trim().length > 0 && (
              <CustomIconButton
                variant='tonal'
                color='secondary'
                aria-label='Hapus pencarian'
                onClick={() => setSearchValue('')}
              >
                <i className='tabler-x' />
              </CustomIconButton>
            )}

            {onRefresh && (
              <CustomIconButton
                variant='tonal'
                color='primary'
                aria-label='Muat ulang'
                disabled={loading}
                onClick={onRefresh}
              >
                <i className='tabler-refresh' />
              </CustomIconButton>
            )}
          </div>

          <Button
            component={Link}
            href='/participant/trainings'
            variant='tonal'
            startIcon={<i className='tabler-school' />}
            className='max-sm:w-full'
          >
            Pelatihan Saya
          </Button>
        </div>
      </div>

      <img
        src='/images/apps/academy/9.png'
        alt=''
        aria-hidden='true'
        className={classnames(
          'absolute bottom-0 end-0 max-bs-[140px] max-is-[140px] max-md:hidden',
          { 'scale-x-[-1]': theme.direction === 'rtl' }
        )}
      />
    </Card>
  )
}

export default ParticipantCatalogHeader
