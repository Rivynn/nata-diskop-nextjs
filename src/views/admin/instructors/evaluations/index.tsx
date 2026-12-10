'use client'

// React Imports
import { useState } from 'react'

// MUI Imports
import Alert from '@mui/material/Alert'
import Grid from '@mui/material/Grid2'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'

// Hook Imports
import {
  useInstructorEvaluations,
  type EvaluationSource
} from '@/hooks/useInstructorEvaluations'

// Component Imports
import InstructorEvaluationHeader from './InstructorEvaluationHeader'
import TotalReviews from './TotalReviews'
import ReviewsStatistics from './ReviewsStatistics'
import InstructorReviewsTable from './InstructorReviewsTable'

export type { EvaluationSource }

type Props = {
  instructorId: string
}

const InstructorEvaluations = ({ instructorId }: Props) => {
  const [source, setSource] = useState<EvaluationSource>('peserta')

  const {
    instructor,
    summary,
    statistics,
    reviews,
    loading,
    error,
    toggleVisibility
  } = useInstructorEvaluations(instructorId, source)

  return (
    <Grid container spacing={6}>
      {error && !loading && (
        <Grid size={{ xs: 12 }}>
          <Alert severity='error'>{error}</Alert>
        </Grid>
      )}

      {/* Instructor Profile */}
      <Grid size={{ xs: 12 }}>
        <InstructorEvaluationHeader
          instructorId={instructorId}
          instructor={instructor}
          loading={loading}
        />
      </Grid>

      {/* Statistics */}
      <Grid size={{ xs: 12, md: 6 }}>
        <TotalReviews
          instructorId={instructorId}
          source={source}
          summary={summary}
          loading={loading}
        />
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <ReviewsStatistics
          instructorId={instructorId}
          source={source}
          statistics={statistics}
          loading={loading}
        />
      </Grid>

      {/* Evaluation Source */}
      <Grid size={{ xs: 12 }}>
        <div className='flex flex-col gap-4'>
          <div className='flex items-center justify-between gap-4'>
            <div>
              <div className='flex items-center gap-2'>
                <i className='tabler-message-star text-primary text-xl' />
                <h5 className='text-lg font-semibold'>Evaluasi</h5>
              </div>
              <p className='text-sm text-textSecondary mt-1'>
                Kelola evaluasi berdasarkan sumber penilaian.
              </p>
            </div>
          </div>

          <Card className='overflow-hidden'>
            <CardContent className='p-0'>
              <Tabs
                value={source}
                onChange={(_, value) => setSource(value as EvaluationSource)}
                variant='scrollable'
                scrollButtons='auto'
                sx={{
                  minHeight: 64,
                  '& .MuiTabs-flexContainer': {
                    gap: 1,
                    px: 2
                  },
                  '& .MuiTab-root': {
                    minHeight: 64,
                    minWidth: 120,
                    borderRadius: '10px 10px 0 0',
                    textTransform: 'none',
                    fontWeight: 500
                  }
                }}
              >
                <Tab
                  value='peserta'
                  icon={<i className='tabler-users' />}
                  iconPosition='start'
                  label='Peserta'
                />
                <Tab
                  value='pegawai'
                  icon={<i className='tabler-building-community' />}
                  iconPosition='start'
                  label='Pegawai'
                />
                <Tab
                  value='mitra'
                  icon={<i className='tabler-building-skyscraper' />}
                  iconPosition='start'
                  label='Mitra'
                />
              </Tabs>
            </CardContent>
          </Card>

          <InstructorReviewsTable
            instructorId={instructorId}
            source={source}
            reviews={reviews}
            loading={loading}
            onToggleVisibility={toggleVisibility}
          />
        </div>
      </Grid>
    </Grid>
  )
}

export default InstructorEvaluations
