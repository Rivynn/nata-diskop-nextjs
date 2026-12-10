'use client'

// React Imports
import { useMemo } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Skeleton from '@mui/material/Skeleton'

// Type Imports
import type { UserDataType } from '@components/card-statistics/HorizontalWithSubtitle'
import type { VendorType } from '@/types/apps/vendorTypes'

// Component Imports
import HorizontalWithSubtitle from '@components/card-statistics/HorizontalWithSubtitle'

interface VendorCardsProps {
  data: VendorType[]
  loading?: boolean
}

const VendorCards = ({ data, loading = false }: VendorCardsProps) => {
  const cards = useMemo<UserDataType[]>(() => {
    const normalized = data.map(v => ({
      ...v,
      status: String(v.status ?? 'PENDING').toUpperCase()
    }))

    const totalVendors = normalized.length
    const activeVendors = normalized.filter(v => v.status === 'ACTIVE').length
    const pendingVendors = normalized.filter(v => v.status === 'PENDING').length
    const inactiveVendors = normalized.filter(v => v.status === 'INACTIVE').length

    return [
      {
        title: 'Total Perusahaan',
        stats: String(totalVendors),
        avatarIcon: 'tabler-building-store',
        avatarColor: 'primary',
        trend: 'positive',
        trendNumber: '0%',
        subtitle: 'Data master perusahaan'
      },
      {
        title: 'Kerja Sama Aktif',
        stats: String(activeVendors),
        avatarIcon: 'tabler-circle-check',
        avatarColor: 'success',
        trend: 'positive',
        trendNumber: '0%',
        subtitle: 'Kerja sama terverifikasi'
      },
      {
        title: 'Dalam Proses',
        stats: String(pendingVendors),
        avatarIcon: 'tabler-clock',
        avatarColor: 'warning',
        trend: 'positive',
        trendNumber: '0%',
        subtitle: 'Menunggu verifikasi/MoU'
      },
      {
        title: 'Tidak Aktif',
        stats: String(inactiveVendors),
        avatarIcon: 'tabler-ban',
        avatarColor: 'error',
        trend: 'negative',
        trendNumber: '0%',
        subtitle: 'Kerja sama nonaktif'
      }
    ]
  }, [data])

  if (loading) {
    return (
      <Grid container spacing={6}>
        {[0, 1, 2, 3].map(idx => (
          <Grid key={idx} size={{ xs: 12, sm: 6, md: 3 }}>
            <Skeleton variant='rounded' height={116} />
          </Grid>
        ))}
      </Grid>
    )
  }

  return (
    <Grid container spacing={6} className='items-stretch'>
      {cards.map((item, index) => (
        <Grid key={index} size={{ xs: 12, sm: 6, md: 3 }} className='flex'>
          <div className='w-full [&>div]:h-full'>
            <HorizontalWithSubtitle {...item} />
          </div>
        </Grid>
      ))}
    </Grid>
  )
}

export default VendorCards
