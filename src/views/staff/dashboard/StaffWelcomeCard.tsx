'use client'

import type { ReactNode } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'

import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { darken, lighten, useTheme } from '@mui/material/styles'
import type { ApexOptions } from 'apexcharts'

import type { ThemeColor } from '@core/types'
import CustomAvatar from '@core/components/mui/Avatar'
import type { StaffDashboardPayload } from '@/services/staff/staff-dashboard.service'

const AppReactApexCharts = dynamic(() => import('@/libs/styles/AppReactApexCharts'))

type DataType = {
  title: string
  value: string
  color: ThemeColor
  icon: ReactNode
}

type Props = {
  dashboard: StaffDashboardPayload | null
}

const StaffWelcomeCard = ({ dashboard }: Props) => {
  const theme = useTheme()
  const belowMdScreen = useMediaQuery(theme.breakpoints.down('md'))

  const summary = dashboard?.overview.summary
  const trainingStatus = dashboard?.overview.trainingStatus
  const staffName = dashboard?.staff.fullName || 'Pegawai DISKOP'

  const totalTrainings = summary?.totalTrainings ?? 0
  const registeredParticipants = summary?.registeredParticipants ?? 0
  const pendingRegistrations = summary?.pendingRegistrations ?? 0
  const issuedCertificates = summary?.issuedCertificates ?? 0

  const items: DataType[] = [
    {
      title: 'Pelatihan Tersedia',
      value: totalTrainings.toLocaleString('id-ID'),
      color: 'primary',
      icon: <i className='tabler-school text-[38px]' />
    },
    {
      title: 'Peserta Terdaftar',
      value: registeredParticipants.toLocaleString('id-ID'),
      color: 'info',
      icon: <i className='tabler-users text-[38px]' />
    },
    {
      title: 'Perlu Verifikasi',
      value: pendingRegistrations.toLocaleString('id-ID'),
      color: 'warning',
      icon: <i className='tabler-user-check text-[38px]' />
    },
    {
      title: 'Sertifikat Terbit',
      value: issuedCertificates.toLocaleString('id-ID'),
      color: 'success',
      icon: <i className='tabler-certificate text-[38px]' />
    }
  ]

  const breakdown = trainingStatus?.breakdown ?? []
  const donutSeries = breakdown.map(b => b.percentage)
  const donutLabels = breakdown.map(b => b.label)

  const options: ApexOptions = {
    chart: { sparkline: { enabled: true } },
    grid: { padding: { left: 20, right: 20 } },
    colors: [
      darken(theme.palette.success.main, 0.15),
      darken(theme.palette.success.main, 0.05),
      'var(--mui-palette-success-main)',
      lighten(theme.palette.success.main, 0.2)
    ],
    stroke: { width: 0 },
    legend: { show: false },
    tooltip: { enabled: false },
    dataLabels: { enabled: false },
    labels: donutLabels.length ? donutLabels : ['Selesai', 'Berjalan', 'Akan Dimulai', 'Draft'],
    states: {
      hover: { filter: { type: 'none' } },
      active: { filter: { type: 'none' } }
    },
    plotOptions: {
      pie: {
        customScale: 0.9,
        donut: {
          size: '70%',
          labels: {
            show: true,
            name: { offsetY: 20, fontSize: '0.875rem' },
            value: {
              offsetY: -15,
              fontWeight: 500,
              fontSize: '1.125rem',
              formatter: value => `${value}%`,
              color: 'var(--mui-palette-text-primary)'
            },
            total: {
              show: true,
              fontSize: '0.8125rem',
              label: 'Pelatihan',
              color: 'var(--mui-palette-text-disabled)',
              formatter: () => String(trainingStatus?.total ?? totalTrainings)
            }
          }
        }
      }
    }
  }

  return (
    <div className='flex max-md:flex-col md:items-center gap-6 plb-6'>
      <div className='md:is-8/12'>
        <div className='flex flex-wrap items-baseline gap-x-2 gap-y-1 mbe-2'>
          <Typography variant='h5'>Selamat datang,</Typography>
          <Typography variant='h4'>{staffName} 👋</Typography>
          {dashboard?.staff.position && (
            <Chip
              size='small'
              variant='tonal'
              color='info'
              label={dashboard.staff.position}
            />
          )}
        </div>

        <div className='mbe-5'>
          <Typography>
            Kelola operasional peserta pelatihan, verifikasi pendaftaran, hingga penerbitan sertifikat melalui panel pegawai.
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            Anda dapat memantau seluruh program pelatihan yang sedang berjalan dan memastikan layanan peserta tepat waktu.
          </Typography>
        </div>

        <div className='flex flex-wrap gap-3 mbe-6'>
          <Button
            component={Link}
            href='/staff/participants'
            variant='contained'
            size='small'
            startIcon={<i className='tabler-users' />}
          >
            Kelola Peserta
          </Button>
          <Button
            component={Link}
            href='/staff/certificates'
            variant='tonal'
            color='success'
            size='small'
            startIcon={<i className='tabler-certificate' />}
          >
            Terbitkan Sertifikat
          </Button>
          <Button
            component={Link}
            href='/staff/trainings'
            variant='outlined'
            color='secondary'
            size='small'
            startIcon={<i className='tabler-eye' />}
          >
            Lihat Pelatihan
          </Button>
        </div>

        <div className='flex flex-wrap max-md:flex-col justify-between gap-6'>
          {items.map((item, i) => (
            <div key={i} className='flex gap-4'>
              <CustomAvatar variant='rounded' skin='light' size={54} color={item.color}>
                {item.icon}
              </CustomAvatar>

              <div>
                <Typography className='font-medium'>{item.title}</Typography>
                <Typography variant='h4' color={`${item.color}.main`}>
                  {item.value}
                </Typography>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Divider orientation={belowMdScreen ? 'horizontal' : 'vertical'} flexItem />

      <div className='flex justify-between md:is-4/12'>
        <div className='flex flex-col justify-between gap-6'>
          <div>
            <Typography variant='h5' className='mbe-1'>
              Status Pelatihan
            </Typography>
            <Typography>Ringkasan program aktif</Typography>
          </div>

          <div>
            <Typography variant='h4' className='mbe-2'>
              {trainingStatus?.total ?? totalTrainings}
              <span className='text-textSecondary'> program</span>
            </Typography>

            <Chip
              label={`${(trainingStatus?.growth ?? 0) >= 0 ? '+' : ''}${trainingStatus?.growth ?? 0}%`}
              variant='tonal'
              size='small'
              color={(trainingStatus?.growth ?? 0) >= 0 ? 'success' : 'warning'}
            />
          </div>
        </div>

        <AppReactApexCharts
          type='donut'
          height={189}
          width={150}
          options={options}
          series={donutSeries.some(v => v > 0) ? donutSeries : [0, 0, 0, 0]}
        />
      </div>
    </div>
  )
}

export default StaffWelcomeCard
