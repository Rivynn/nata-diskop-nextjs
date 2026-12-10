'use client'

import { useMemo } from 'react'

import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Skeleton from '@mui/material/Skeleton'

import type { UsersType } from '@/types/apps/userTypes'
import type { UserDataType } from '@components/card-statistics/HorizontalWithSubtitle'

import { useAdminManagement } from '@/hooks/admin/useAdminManagement'
import HorizontalWithSubtitle from '@components/card-statistics/HorizontalWithSubtitle'

type Props = {
  adminData?: UsersType[]
}

const formatTrend = (current: number, prev: number): {
  trend: 'up' | 'down'
  trendNumber: string
} => {
  if (prev <= 0) {
    return {
      trend: current > 0 ? 'up' : 'down',
      trendNumber: current > 0 ? '100%' : '0%'
    }
  }

  const diffPct = ((current - prev) / prev) * 100
  const absFormatted = `${Math.abs(diffPct).toFixed(1)}%`

  return {
    trend: diffPct >= 0 ? 'up' : 'down',
    trendNumber: absFormatted
  }
}

const AdminListCardsSkeleton = () => {
  return (
    <Grid container spacing={6}>
      {Array.from({ length: 4 }).map((_, index) => (
        <Grid
          key={`admin-card-skeleton-${index}`}
          size={{
            xs: 12,
            sm: 6,
            md: 3
          }}
        >
          <Card>
            <CardContent className='flex items-center justify-between gap-3'>
              <div className='flex flex-col gap-2 flex-1'>
                <Skeleton variant='text' width='60%' height={20} />
                <Skeleton variant='text' width='35%' height={32} />
                <Skeleton variant='text' width='75%' height={18} />
              </div>
              <Skeleton variant='rounded' width={42} height={42} />
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  )
}

const AdminListCards = ({ adminData }: Props) => {
  const { admins: fetchedAdmins, isLoading } = useAdminManagement()

  const effectiveAdmins = useMemo(() => {
    if (adminData && adminData.length > 0) {
      return adminData
    }

    return fetchedAdmins
  }, [adminData, fetchedAdmins])

  const stats = useMemo(() => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    const prevMonthDate = new Date(currentYear, currentMonth - 1, 1)
    const prevMonth = prevMonthDate.getMonth()
    const prevYear = prevMonthDate.getFullYear()

    const totalAdmins = effectiveAdmins.length

    const activeAdmins = effectiveAdmins.filter(
      user => user.status === 'active'
    ).length

    const pendingAdmins = effectiveAdmins.filter(
      user => user.status === 'pending'
    ).length

    const newAdmins = effectiveAdmins.filter(user => {
      const createdAt = new Date(user.createdAt)

      return (
        !Number.isNaN(createdAt.getTime()) &&
        createdAt.getMonth() === currentMonth &&
        createdAt.getFullYear() === currentYear
      )
    }).length

    const prevMonthNewAdmins = effectiveAdmins.filter(user => {
      const createdAt = new Date(user.createdAt)

      return (
        !Number.isNaN(createdAt.getTime()) &&
        createdAt.getMonth() === prevMonth &&
        createdAt.getFullYear() === prevYear
      )
    }).length

    const prevTotalEstimate = Math.max(0, totalAdmins - newAdmins)
    const totalTrendInfo = formatTrend(totalAdmins, prevTotalEstimate)
    const newTrendInfo = formatTrend(newAdmins, prevMonthNewAdmins)

    const activePct =
      totalAdmins > 0 ? `${((activeAdmins / totalAdmins) * 100).toFixed(1)}%` : '0%'
    const pendingPct =
      totalAdmins > 0 ? `${((pendingAdmins / totalAdmins) * 100).toFixed(1)}%` : '0%'

    return {
      totalAdmins,
      activeAdmins,
      pendingAdmins,
      newAdmins,
      totalTrendInfo,
      newTrendInfo,
      activePct,
      pendingPct
    }
  }, [effectiveAdmins])

  if (isLoading && (!adminData || adminData.length === 0)) {
    return <AdminListCardsSkeleton />
  }

  const data: UserDataType[] = [
    {
      title: 'Total Administrator',
      stats: stats.totalAdmins.toString(),
      avatarIcon: 'tabler-shield',
      avatarColor: 'primary',
      trend: stats.totalTrendInfo.trend,
      trendNumber: stats.totalTrendInfo.trendNumber,
      subtitle: 'Total akun administrator'
    },
    {
      title: 'Administrator Aktif',
      stats: stats.activeAdmins.toString(),
      avatarIcon: 'tabler-shield-check',
      avatarColor: 'success',
      trend: 'up',
      trendNumber: stats.activePct,
      subtitle: 'Rasio akun aktif'
    },
    {
      title: 'Menunggu Aktivasi',
      stats: stats.pendingAdmins.toString(),
      avatarIcon: 'tabler-shield-question',
      avatarColor: 'warning',
      trend: stats.pendingAdmins > 0 ? 'down' : 'up',
      trendNumber: stats.pendingPct,
      subtitle: 'Rasio menunggu aktivasi'
    },
    {
      title: 'Administrator Baru',
      stats: stats.newAdmins.toString(),
      avatarIcon: 'tabler-shield-plus',
      avatarColor: 'info',
      trend: stats.newTrendInfo.trend,
      trendNumber: stats.newTrendInfo.trendNumber,
      subtitle: 'Bulan ini'
    }
  ]

  return (
    <Grid container spacing={6}>
      {data.map((item, index) => (
        <Grid
          key={index}
          size={{
            xs: 12,
            sm: 6,
            md: 3
          }}
        >
          <HorizontalWithSubtitle {...item} />
        </Grid>
      ))}
    </Grid>
  )
}

export default AdminListCards
