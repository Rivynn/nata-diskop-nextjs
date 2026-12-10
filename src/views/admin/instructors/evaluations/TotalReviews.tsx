'use client'

// MUI Imports
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'

// Hook Imports
import {
  useInstructorEvaluations,
  type EvaluationSource,
  type SourceSummaryDTO
} from '@/hooks/useInstructorEvaluations'

type Props = {
  instructorId: string
  source: EvaluationSource
  summary?: SourceSummaryDTO
  loading?: boolean
}

const sourceConfig: Record<
  EvaluationSource,
  {
    label: string
    description: string
    icon: string
  }
> = {
  peserta: {
    label: 'peserta',
    description: 'Evaluasi berasal dari peserta yang mengikuti pelatihan.',
    icon: 'tabler-users'
  },
  pegawai: {
    label: 'pegawai',
    description: 'Evaluasi berasal dari pegawai internal DISKOP.',
    icon: 'tabler-building-community'
  },
  mitra: {
    label: 'mitra',
    description: 'Evaluasi berasal dari mitra dan pihak industri.',
    icon: 'tabler-building-skyscraper'
  }
}

const TotalReviews = ({
                        instructorId,
                        source,
                        summary: summaryProp,
                        loading: loadingProp
                      }: Props) => {
  const theme = useTheme()
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'))

  const hookState = useInstructorEvaluations(instructorId, source)
  const data = summaryProp ?? hookState.summary
  const loading = loadingProp ?? (!summaryProp && hookState.loading)

  const config = sourceConfig[source]
  const totalReviews = data.totalReviews
  const weightedRating = data.weightedRating
  const positivePercentage = data.positivePercentage
  const weeklyGrowth = data.weeklyGrowth

  return (
    <Card className='bs-full'>
      <CardContent>
        {loading ? (
          <div className='flex max-sm:flex-col items-center gap-6'>
            <div className='flex flex-col gap-2 is-full sm:is-6/12'>
              <Skeleton variant='text' width={120} height={44} />
              <Skeleton variant='text' width={180} height={24} />
              <Skeleton variant='text' width={220} height={20} />
            </div>
            <Divider
              orientation={isSmallScreen ? 'horizontal' : 'vertical'}
              flexItem
            />
            <div className='flex flex-col gap-3 is-full sm:is-6/12'>
              {[5, 4, 3, 2, 1].map(n => (
                <Skeleton key={n} variant='rounded' height={14} />
              ))}
            </div>
          </div>
        ) : (
          <div className='flex max-sm:flex-col items-center gap-6'>
            <div className='flex flex-col items-start gap-2 is-full sm:is-6/12'>
              <div className='flex items-center gap-2'>
                <Typography variant='h3' color='primary.main'>
                  {weightedRating.toFixed(2)}
                </Typography>
                <i className='tabler-star-filled text-[32px] text-primary' />
              </div>

              <Typography className='font-medium' color='text.primary'>
                Total {totalReviews.toLocaleString('id-ID')} evaluasi {config.label}
              </Typography>

              <div className='flex items-center gap-1.5'>
                <i className={`${config.icon} text-textSecondary text-[18px]`} />
                <Typography variant='body2' color='text.secondary'>
                  {config.description}
                </Typography>
              </div>

              <div className='flex flex-wrap items-center gap-2 mt-1'>
                <Chip
                  label={`+${weeklyGrowth} minggu ini`}
                  variant='tonal'
                  size='small'
                  color='primary'
                />
                <Chip
                  label={`${positivePercentage}% positif`}
                  variant='tonal'
                  size='small'
                  color='success'
                />
              </div>
            </div>

            <Divider
              orientation={isSmallScreen ? 'horizontal' : 'vertical'}
              flexItem
            />

            <div className='flex flex-col gap-3 is-full sm:is-6/12'>
              {data.breakdown.map(item => {
                const percentage =
                  totalReviews > 0
                    ? Math.round((item.value / totalReviews) * 100)
                    : 0

                return (
                  <div key={item.rating} className='flex items-center gap-2'>
                    <Typography variant='body2' className='text-nowrap'>
                      {item.rating}{' '}
                      <i className='tabler-star-filled text-warning text-[12px]' />
                    </Typography>

                    <LinearProgress
                      color='primary'
                      value={percentage}
                      variant='determinate'
                      className='bs-2 is-full'
                    />

                    <Typography variant='body2' className='min-is-[28px] text-end'>
                      {item.value.toLocaleString('id-ID')}
                    </Typography>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default TotalReviews
