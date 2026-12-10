'use client'

import Grid from '@mui/material/Grid2'

import type { UserDataType } from '@components/card-statistics/HorizontalWithSubtitle'
import HorizontalWithSubtitle from '@components/card-statistics/HorizontalWithSubtitle'
import type { AttendanceStatsSummary } from '@/hooks/attendance/useAttendance'

type AttendanceCardsProps = {
  stats?: AttendanceStatsSummary
}

const AttendanceCards = ({ stats }: AttendanceCardsProps) => {
  const summary = stats ?? {
    totalSessions: 0,
    presentCount: 0,
    permissionOrSickCount: 0,
    absentCount: 0
  }

  const totalRecorded =
    summary.presentCount + summary.permissionOrSickCount + summary.absentCount

  const presentRate =
    totalRecorded > 0
      ? `${((summary.presentCount / totalRecorded) * 100).toFixed(1)}%`
      : '0.0%'

  const absentRate =
    totalRecorded > 0
      ? `${((summary.absentCount / totalRecorded) * 100).toFixed(1)}%`
      : '0.0%'

  const cards: UserDataType[] = [
    {
      title: 'Total Sesi',
      stats: String(summary.totalSessions),
      avatarIcon: 'tabler-calendar-event',
      avatarColor: 'primary',
      trend: 'positive',
      trendNumber: presentRate,
      subtitle: 'Akumulasi sesi pelatihan tercatat'
    },
    {
      title: 'Hadir',
      stats: String(summary.presentCount),
      avatarIcon: 'tabler-user-check',
      avatarColor: 'success',
      trend: 'positive',
      trendNumber: presentRate,
      subtitle: 'Peserta hadir di sesi pelatihan'
    },
    {
      title: 'Izin / Sakit',
      stats: String(summary.permissionOrSickCount),
      avatarIcon: 'tabler-user-exclamation',
      avatarColor: 'warning',
      trend: 'negative',
      trendNumber:
        totalRecorded > 0
          ? `${((summary.permissionOrSickCount / totalRecorded) * 100).toFixed(1)}%`
          : '0.0%',
      subtitle: 'Dengan keterangan izin atau sakit'
    },
    {
      title: 'Tanpa Keterangan',
      stats: String(summary.absentCount),
      avatarIcon: 'tabler-user-x',
      avatarColor: 'error',
      trend: 'negative',
      trendNumber: absentRate,
      subtitle: 'Alpa dari sesi pelatihan'
    }
  ]

  return (
    <Grid container spacing={6} alignItems='stretch'>
      {cards.map((item, i) => (
        <Grid
          key={i}
          size={{ xs: 12, sm: 6, md: 3 }}
          sx={{ display: 'flex' }}
        >
          <HorizontalWithSubtitle
            {...item}
            sx={{ width: '100%', height: '100%' }}
          />
        </Grid>
      ))}
    </Grid>
  )
}

export default AttendanceCards
