'use client'

// Next Imports
import dynamic from 'next/dynamic'

// MUI Imports
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

// Third-party Imports
import type { ApexOptions } from 'apexcharts'

// Type Imports
import type { TrainerEvaluationSummary } from '@/hooks/trainer/useTrainerEvaluations'

// Styled Component Imports
const AppReactApexCharts = dynamic(() => import('@/libs/styles/AppReactApexCharts'))

type Props = {
  summary: TrainerEvaluationSummary
}

const EvaluationsStatistics = ({ summary }: Props) => {
  const theme = useTheme()
  const successLightOpacity = 'var(--mui-palette-success-lightOpacity)'
  const series = [{ data: summary.weeklySeries }]

  const options: ApexOptions = {
    chart: {
      parentHeightOffset: 0,
      toolbar: { show: false }
    },
    plotOptions: {
      bar: {
        borderRadius: 6,
        distributed: true,
        columnWidth: '40%'
      }
    },
    legend: { show: false },
    tooltip: {
      enabled: true,
      y: {
        formatter: val => `${val} Evaluasi`
      }
    },
    dataLabels: { enabled: false },
    colors: [
      successLightOpacity,
      successLightOpacity,
      successLightOpacity,
      successLightOpacity,
      successLightOpacity,
      successLightOpacity,
      'var(--mui-palette-success-main)'
    ],
    states: {
      hover: {
        filter: { type: 'none' }
      },
      active: {
        filter: { type: 'none' }
      }
    },
    grid: {
      show: false,
      padding: {
        top: -30,
        left: 0,
        right: 0,
        bottom: -12
      }
    },
    xaxis: {
      categories: ['H-6', 'H-5', 'H-4', 'H-3', 'H-2', 'H-1', 'Hari Ini'],
      axisTicks: { show: false },
      axisBorder: { show: false },
      tickPlacement: 'on',
      labels: {
        style: {
          colors: 'var(--mui-palette-text-disabled)',
          fontFamily: theme.typography.fontFamily,
          fontSize: theme.typography.body2.fontSize as string
        }
      }
    },
    yaxis: { show: false }
  }

  return (
    <Card className='bs-full' sx={{ borderRadius: 2.5 }}>
      <CardContent>
        <div className='flex flex-col sm:flex-row items-center gap-6'>
          <div className='bs-full flex flex-col items-start justify-between gap-6 is-full sm:is-6/12'>
            <div className='flex flex-col items-start gap-2'>
              <Typography variant='h5'>Statistik Evaluasi</Typography>
              <div className='flex items-center gap-2 flex-wrap'>
                <Typography>{summary.recentWeekCount} Evaluasi baru</Typography>
                <Chip
                  label='7 Hari Terakhir'
                  variant='tonal'
                  size='small'
                  color='success'
                />
              </div>
            </div>

            <div className='flex flex-col items-start gap-1.5'>
              <Typography color='text.primary'>
                <span className='text-success font-semibold'>{summary.positivePercentage}%</span>{' '}
                Evaluasi positif (4–5 ★)
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                {summary.visibleCount} dipublikasikan • {summary.hiddenCount} disembunyikan
              </Typography>
            </div>
          </div>

          <div className='flex justify-center is-full sm:is-6/12'>
            <AppReactApexCharts
              type='bar'
              width='100%'
              height={156}
              series={series}
              options={options}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default EvaluationsStatistics
