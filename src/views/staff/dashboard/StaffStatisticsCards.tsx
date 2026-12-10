'use client'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'

import type { ThemeColor } from '@core/types'
import CustomAvatar from '@core/components/mui/Avatar'
import type { StaffDashboardPayload } from '@/services/staff/staff-dashboard.service'

type StatisticData = {
  title: string
  value: string
  subtitle: string
  subtitleColor: string
  icon: string
  color: ThemeColor
}

type Props = {
  dashboard: StaffDashboardPayload | null
}

const StaffStatisticsCards = ({ dashboard }: Props) => {
  const summary = dashboard?.overview.summary

  const cards: StatisticData[] = [
    {
      title: 'Peserta Terdaftar',
      value: (summary?.registeredParticipants ?? 0).toLocaleString('id-ID'),
      subtitle: `${(summary?.growth.participants ?? 0) >= 0 ? '+' : ''}${summary?.growth.participants ?? 0}% dari bulan lalu`,
      subtitleColor: (summary?.growth.participants ?? 0) >= 0 ? 'success.main' : 'warning.main',
      icon: 'tabler-users',
      color: 'primary'
    },
    {
      title: 'Antrean Pendaftaran',
      value: (summary?.pendingRegistrations ?? 0).toLocaleString('id-ID'),
      subtitle: `${summary?.pendingParticipants ?? 0} akun menunggu verifikasi`,
      subtitleColor: 'warning.main',
      icon: 'tabler-clipboard-check',
      color: 'warning'
    },
    {
      title: 'Sertifikat Terbit',
      value: (summary?.issuedCertificates ?? 0).toLocaleString('id-ID'),
      subtitle: `${(summary?.growth.certificates ?? 0) >= 0 ? '+' : ''}${summary?.growth.certificates ?? 0}% dari bulan lalu`,
      subtitleColor: 'success.main',
      icon: 'tabler-certificate',
      color: 'success'
    },
    {
      title: 'Siap Diterbitkan',
      value: (summary?.passedReadyCertificates ?? 0).toLocaleString('id-ID'),
      subtitle: `${summary?.draftCertificates ?? 0} sertifikat berstatus draft`,
      subtitleColor: 'info.main',
      icon: 'tabler-file-certificate',
      color: 'info'
    }
  ]

  return (
    <Card>
      <CardContent className='flex max-md:flex-col md:items-center p-0'>
        {cards.map((item, index) => (
          <div key={item.title} className='flex flex-1 items-center gap-4 p-6'>
            <CustomAvatar variant='rounded' skin='light' color={item.color} size={54}>
              <i className={`${item.icon} text-[28px]`} />
            </CustomAvatar>

            <div className='flex flex-col gap-0.5'>
              <Typography variant='body2' color='text.secondary'>
                {item.title}
              </Typography>

              <Typography variant='h4' className='font-medium' color='text.primary'>
                {item.value}
              </Typography>

              <Typography variant='body2' color={item.subtitleColor}>
                {item.subtitle}
              </Typography>
            </div>

            {index < cards.length - 1 && (
              <Divider orientation='vertical' flexItem className='max-md:hidden mis-auto' />
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

export default StaffStatisticsCards
