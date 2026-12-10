'use client'

// React Imports
import { useMemo } from 'react'

// Next Imports
import dynamic from 'next/dynamic'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

// Third-party Imports
import type { ApexOptions } from 'apexcharts'

// Hook Imports
import {
  useInstructorEvaluations,
  type EvaluationSource,
  type WeeklyStatisticsDTO
} from '@/hooks/useInstructorEvaluations'

// Styled Component Imports
const AppReactApexCharts = dynamic(
  () => import('@/libs/styles/AppReactApexCharts')
)

type Props = {
  instructorId: string
  source: EvaluationSource
  statistics?: WeeklyStatisticsDTO
  loading?: boolean
}

const sourceConfig: Record<
  EvaluationSource,
  {
    title: string
    reviewLabel: string
    positiveLabel: string
    icon: string
  }
> = {
  peserta: {
    title: 'Statistik Evaluasi Peserta',
    reviewLabel: 'evaluasi baru',
    positiveLabel: 'evaluasi positif',
    icon: 'tabler-users'
  },
  pegawai: {
    title: 'Statistik Evaluasi Pegawai',
    reviewLabel: 'evaluasi baru',
    positiveLabel: 'evaluasi positif',
    icon: 'tabler-building-community'
  },
  mitra: {
    title: 'Statistik Evaluasi Mitra',
    reviewLabel: 'evaluasi baru',
    positiveLabel: 'evaluasi positif',
    icon: 'tabler-building-skyscraper'
  }
}

const EMPTY_STATS: WeeklyStatisticsDTO = {
  series: [0, 0, 0, 0, 0, 0, 0],
  newReviews: 0,
  change: 0,
  positivePercentage: 0
}

const ReviewsStatistics = ({
                             instructorId,
                             source,
                             statistics: statisticsProp,
                             loading: loadingProp
                           }: Props) => {
  const theme = useTheme()

  const hookState = useInstructorEvaluations(instructorId, source)
  const data = statisticsProp ?? hookState.statistics ?? EMPTY_STATS
  const loading = loadingProp ?? (!statisticsProp && hookState.loading)
  const config = sourceConfig[source]

  const series = useMemo(
    () => [
      {
        name: 'Evaluasi',
        data: data.series
      }
    ],
    [data.series]
  )

  const highestIndex = useMemo(() => {
    let maxVal = -1
    let maxIdx = 4
    data.series.forEach((val, idx) => {
      if (val > maxVal) {
        maxVal = val
        maxIdx = idx
      }
    })
    return maxVal > 0 ? maxIdx : 4
  }, [data.series])

  const successLightOpacity = 'var(--mui-palette-success-lightOpacity)'

  const options: ApexOptions = useMemo(
    () => ({
      chart: {
        parentHeightOffset: 0,
        toolbar: {
          show: false
        }
      },
      plotOptions: {
        bar: {
          borderRadius: 6,
          distributed: true,
          columnWidth: '40%'
        }
      },
      legend: {
        show: false
      },
      tooltip: {
        enabled: false
      },
      dataLabels: {
        enabled: false
      },
      colors: Array.from({ length: 7 }, (_, idx) =>
        idx === highestIndex ? 'var(--mui-palette-success-main)' : successLightOpacity
      ),
      states: {
        hover: {
          filter: {
            type: 'none'
          }
        },
        active: {
          filter: {
            type: 'none'
          }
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
        categories: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
        axisTicks: {
          show: false
        },
        axisBorder: {
          show: false
        },
        tickPlacement: 'on',
        labels: {
          style: {
            colors: 'var(--mui-palette-text-disabled)',
            fontFamily: theme.typography.fontFamily,
            fontSize: theme.typography.body2.fontSize as string
          }
        }
      },
      yaxis: {
        show: false
      },
      responsive: [
        {
          breakpoint: 600,
          options: {
            chart: {
              width: 275
            }
          }
        }
      ]
    }),
    [
      highestIndex,
      successLightOpacity,
      theme.typography.body2.fontSize,
      theme.typography.fontFamily
    ]
  )

  const changePrefix = data.change >= 0 ? '+' : ''
  const changeColor = data.change >= 0 ? 'success' : 'error'

  return (
    <Card className='bs-full'>
      <CardContent>
        {loading ? (
          <Grid container spacing={6}>
            <Grid
              size={{ xs: 12, sm: 6 }}
              className='flex flex-col justify-between gap-4'
            >
              <Skeleton variant='text' width={200} height={32} />
              <Skeleton variant='text' width={150} height={24} />
              <Skeleton variant='text' width={130} height={24} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Skeleton variant='rounded' height={156} />
            </Grid>
          </Grid>
        ) : (
          <Grid container spacing={6}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <div className='bs-full flex flex-col items-start justify-between gap-6'>
                <div className='flex flex-col items-start gap-2'>
                  <div className='flex items-center gap-2'>
                    <i className={`${config.icon} text-primary text-[22px]`} />
                    <Typography variant='h5'>{config.title}</Typography>
                  </div>

                  <div className='flex items-center gap-2'>
                    <Typography>
                      {data.newReviews.toLocaleString('id-ID')} {config.reviewLabel}
                    </Typography>

                    <Chip
                      label={`${changePrefix}${data.change}%`}
                      variant='tonal'
                      size='small'
                      color={changeColor}
                    />
                  </div>
                </div>

                <div className='flex flex-col items-start gap-2'>
                  <Typography color='text.primary'>
                    <span className='text-success'>{data.positivePercentage}%</span>{' '}
                    {config.positiveLabel}
                  </Typography>

                  <Typography variant='body2' color='text.secondary'>
                    Laporan Mingguan
                  </Typography>
                </div>
              </div>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }} className='flex justify-center'>
              <AppReactApexCharts
                type='bar'
                width='100%'
                height={156}
                series={series}
                options={options}
              />
            </Grid>
          </Grid>
        )}
      </CardContent>
    </Card>
  )
}

export default ReviewsStatistics
