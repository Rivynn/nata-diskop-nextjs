'use client'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'

import { useAccessActivity } from '@/hooks/access/useAccessActivity'

import ActivityCards from './ActivityCards'
import ActivityTable from './ActivityTable'

const Activity = () => {
  const {
    activities,
    isLoading,
    isRefreshing,
    errorMessage,
    refetchActivities
  } = useAccessActivity()

  return (
    <div className='flex flex-col gap-6'>
      {/* Header */}
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex flex-col gap-1'>
          <Typography variant='h4'>
            Log Aktivitas
          </Typography>

          <Typography
            color='text.secondary'
          >
            Riwayat aktivitas seluruh pengguna dan
            perubahan data di dalam sistem.
          </Typography>
        </div>

        <Button
          variant='tonal'
          color='secondary'
          onClick={refetchActivities}
          disabled={isLoading || isRefreshing}
          startIcon={
            isRefreshing ? (
              <CircularProgress size={16} color='inherit' />
            ) : (
              <i className='tabler-refresh' />
            )
          }
        >
          {isRefreshing ? 'Memperbarui...' : 'Segarkan'}
        </Button>
      </div>

      {/* Error State */}
      {errorMessage && (
        <Alert
          severity='error'
          action={
            <Button
              color='inherit'
              size='small'
              onClick={refetchActivities}
            >
              Coba Lagi
            </Button>
          }
        >
          {errorMessage}
        </Alert>
      )}

      {/* Summary */}
      <ActivityCards
        activities={activities}
      />

      {/* Table */}
      {isLoading && activities.length === 0 ? (
        <div className='flex items-center justify-center py-12'>
          <CircularProgress />
        </div>
      ) : (
        <ActivityTable
          data={activities}
        />
      )}
    </div>
  )
}

export default Activity
