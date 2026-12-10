'use client'

// MUI Imports
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import LinearProgress from '@mui/material/LinearProgress'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'

// Type Imports
import type { TrainerEvaluationSummary } from '@/hooks/trainer/useTrainerEvaluations'

type Props = {
  summary: TrainerEvaluationSummary
}

const TotalEvaluations = ({ summary }: Props) => {
  const theme = useTheme()
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const total = summary.totalRatings

  return (
    <Card className='bs-full' sx={{ borderRadius: 2.5 }}>
      <CardContent>
        <div className='flex max-sm:flex-col items-center gap-6'>
          <div className='flex flex-col items-start gap-2 is-full sm:is-6/12'>
            <div className='flex items-center gap-2'>
              <Typography variant='h3' color='primary.main'>
                {summary.averageRating.toFixed(2)}
              </Typography>
              <i className='tabler-star-filled text-[32px] text-primary' />
            </div>

            <Typography className='font-medium' color='text.primary'>
              Total {total} evaluasi diterima
            </Typography>

            <Typography variant='body2' color='text.secondary'>
              Penilaian dari peserta, staf, dan mitra pelatihan
            </Typography>

            <Chip
              label={`+${summary.recentWeekCount} Minggu ini`}
              variant='tonal'
              size='small'
              color='primary'
            />
          </div>

          <Divider orientation={isSmallScreen ? 'horizontal' : 'vertical'} flexItem />

          <div className='flex flex-col gap-3 is-full sm:is-6/12'>
            {summary.breakdown.map(item => (
              <div key={item.rating} className='flex items-center gap-2.5'>
                <Typography variant='body2' className='text-nowrap min-is-[56px]'>
                  {item.rating} Bintang
                </Typography>

                <LinearProgress
                  color='primary'
                  value={total > 0 ? Math.round((item.count / total) * 100) : 0}
                  variant='determinate'
                  className='bs-2 is-full rounded'
                />

                <Typography variant='body2' className='min-is-[28px] text-right'>
                  {item.count}
                </Typography>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default TotalEvaluations
