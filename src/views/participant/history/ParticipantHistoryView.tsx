'use client'

import Alert from '@mui/material/Alert'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'

import { useParticipantHistory } from '@/hooks/participant/useParticipantHistory'
import HistorySummaryCards from './HistorySummaryCards'
import HistoryListTable from './HistoryListTable'

import './ParticipantHistoryView.css'

const ParticipantHistoryView = () => {
  const { summary, items, loading, error, refetch } = useParticipantHistory()

  return (
    <Grid container spacing={5}>
      {error && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            action={
              <Tooltip title='Muat Ulang'>
                <IconButton color='inherit' size='small' onClick={refetch}>
                  <i className='tabler-refresh' />
                </IconButton>
              </Tooltip>
            }
          >
            {error}
          </Alert>
        </Grid>
      )}

      <Grid size={{ xs: 12 }}>
        <HistorySummaryCards summary={summary} />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <HistoryListTable items={items} loading={loading} onRefresh={refetch} />
      </Grid>
    </Grid>
  )
}

export default ParticipantHistoryView
