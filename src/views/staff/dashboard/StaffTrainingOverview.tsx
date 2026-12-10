'use client'

import dynamic from 'next/dynamic'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

import classnames from 'classnames'
import type { ApexOptions } from 'apexcharts'

import OptionMenu from '@core/components/option-menu'
import type {
  StaffCategoryPeriod,
  StaffDashboardPayload
} from '@/services/staff/staff-dashboard.service'

const AppReactApexCharts = dynamic(() => import('@/libs/styles/AppReactApexCharts'))

type Props = {
  dashboard: StaffDashboardPayload | null
  onPeriodChange: (period: StaffCategoryPeriod) => void
}

const StaffTrainingOverview = ({ dashboard, onPeriodChange }: Props) => {
  const theme = useTheme()

  const categoriesData = dashboard?.categories
  const labels = categoriesData?.labels ?? []
  const seriesValues = categoriesData?.series ?? []
  const leftColumn = categoriesData?.leftColumn ?? []
  const rightColumn = categoriesData?.rightColumn ?? []

  const series = [{ data: seriesValues }]

  const options: ApexOptions = {
    chart: {
      parentHeightOffset: 0,
      toolbar: { show: false }
    },
    plotOptions: {
      bar: {
        horizontal: true,
        barHeight: '70%',
        distributed: true,
        borderRadius: 7,
        borderRadiusApplication: 'end'
      }
    },
    colors: [
      'var(--mui-palette-primary-main)',
      'var(--mui-palette-info-main)',
      'var(--mui-palette-success-main)',
      'var(--mui-palette-secondary-main)',
      'var(--mui-palette-error-main)',
      'var(--mui-palette-warning-main)'
    ],
    grid: {
      strokeDashArray: 8,
      borderColor: 'var(--mui-palette-divider)',
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
      padding: { top: -25, left: 21, right: 25, bottom: 0 }
    },
    dataLabels: {
      enabled: true,
      offsetY: 8,
      style: {
        colors: ['#fff'],
        fontWeight: 500,
        fontSize: '0.8125rem'
      },
      formatter(_val: string, opt: { dataPointIndex: number }) {
        return labels[opt.dataPointIndex] ?? ''
      }
    },
    tooltip: {
      enabled: true,
      style: { fontSize: '0.75rem' },
      onDatasetHover: { highlightDataSeries: false }
    },
    legend: { show: false },
    states: {
      hover: { filter: { type: 'none' } },
      active: { filter: { type: 'none' } }
    },
    xaxis: {
      axisTicks: { show: false },
      axisBorder: { show: false },
      categories: ['6', '5', '4', '3', '2', '1'],
      labels: {
        formatter: val => `${val}%`,
        style: {
          fontSize: '0.8125rem',
          colors: 'var(--mui-palette-text-disabled)'
        }
      }
    },
    yaxis: {
      labels: {
        align: theme.direction === 'rtl' ? 'right' : 'left',
        style: {
          fontWeight: 500,
          fontSize: '0.8125rem',
          colors: 'var(--mui-palette-text-disabled)'
        },
        offsetX: theme.direction === 'rtl' ? -15 : -30
      }
    }
  }

  return (
    <Card className='h-full'>
      <CardHeader
        title='Kategori Pelatihan Paling Diminati'
        subheader='Distribusi peminatan peserta berdasarkan kategori pelatihan'
        action={
          <OptionMenu
            options={[
              {
                text: 'Bulan Ini',
                menuItemProps: { onClick: () => onPeriodChange('month') }
              },
              {
                text: '3 Bulan Terakhir',
                menuItemProps: { onClick: () => onPeriodChange('quarter') }
              },
              {
                text: 'Tahun Ini',
                menuItemProps: { onClick: () => onPeriodChange('year') }
              }
            ]}
          />
        }
      />

      <CardContent>
        <Grid container>
          <Grid size={{ xs: 12, sm: 6 }} className='max-sm:mbe-6'>
            <AppReactApexCharts
              type='bar'
              height={296}
              width='100%'
              series={series}
              options={options}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }} alignSelf='center'>
            <div className='flex justify-around items-start'>
              <div className='flex flex-col gap-y-12'>
                {leftColumn.map((item, i) => (
                  <div key={i} className='flex gap-2'>
                    <i
                      className={classnames(
                        'tabler-circle-filled text-xs m-[5px]',
                        item.colorClass
                      )}
                    />
                    <div>
                      <Typography>{item.title}</Typography>
                      <Typography variant='h5'>{`${item.value}%`}</Typography>
                    </div>
                  </div>
                ))}
              </div>

              <div className='flex flex-col gap-y-12'>
                {rightColumn.map((item, i) => (
                  <div key={i} className='flex gap-2'>
                    <i
                      className={classnames(
                        'tabler-circle-filled text-xs m-[5px]',
                        item.colorClass
                      )}
                    />
                    <div>
                      <Typography>{item.title}</Typography>
                      <Typography variant='h5'>{`${item.value}%`}</Typography>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default StaffTrainingOverview
