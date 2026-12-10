'use client'

// MUI Imports
import Grid from '@mui/material/Grid2'

// Type Imports
import type { UserDataType } from '@components/card-statistics/HorizontalWithSubtitle'
import type { UserStatsSummary } from '@/services/user-management.service'

// Component Imports
import HorizontalWithSubtitle from '@components/card-statistics/HorizontalWithSubtitle'

type Props = {
  stats?: UserStatsSummary
}

const UserListCards = ({ stats }: Props) => {
  const total = stats?.totalUsers ?? 0
  const active = stats?.activeUsers ?? 0
  const pending = stats?.pendingUsers ?? 0
  const newThisMonth = stats?.newUsersThisMonth ?? 0

  const data: UserDataType[] = [
    {
      title: 'Total Pengguna',
      stats: total.toLocaleString('id-ID'),
      avatarIcon: 'tabler-users',
      avatarColor: 'primary',
      trend: stats?.totalTrend?.startsWith('-') ? 'negative' : 'positive',
      trendNumber: stats?.totalTrend ?? '0%',
      subtitle: 'Seluruh akun terdaftar'
    },
    {
      title: 'Pengguna Aktif',
      stats: active.toLocaleString('id-ID'),
      avatarIcon: 'tabler-user-check',
      avatarColor: 'success',
      trend: 'positive',
      trendNumber: stats?.activeTrend ?? '0%',
      subtitle: 'Akun aktif saat ini'
    },
    {
      title: 'Menunggu Verifikasi',
      stats: pending.toLocaleString('id-ID'),
      avatarIcon: 'tabler-user-search',
      avatarColor: 'warning',
      trend: pending > 0 ? 'negative' : 'positive',
      trendNumber: stats?.pendingTrend ?? '0%',
      subtitle: 'Perlu ditindaklanjuti'
    },
    {
      title: 'Pengguna Baru',
      stats: newThisMonth.toLocaleString('id-ID'),
      avatarIcon: 'tabler-user-plus',
      avatarColor: 'info',
      trend: stats?.newTrend?.startsWith('-') ? 'negative' : 'positive',
      trendNumber: stats?.newTrend ?? '0%',
      subtitle: 'Bulan ini'
    }
  ]

  return (
    <Grid container spacing={6}>
      {data.map((item, i) => (
        <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
          <HorizontalWithSubtitle {...item} />
        </Grid>
      ))}
    </Grid>
  )
}

export default UserListCards
