'use client'

import Alert from '@mui/material/Alert'
import Grid from '@mui/material/Grid2'

import { useParticipants } from '@/hooks/participant/useParticipants'
import type { ParticipantListItemType } from '@/types/apps/participantTypes'

import ParticipantListCards from './ParticipantListCards'
import ParticipantListTable from './ParticipantListTable'

type ParticipantListProps = {
  participantData?: ParticipantListItemType[] | null
  onRefresh?: () => Promise<void> | void
}

const ParticipantList = ({
                           participantData,
                           onRefresh
                         }: ParticipantListProps) => {
  const { participants, loading, error, refetch } =
    useParticipants(participantData)

  const handleRefresh = async () => {
    await refetch()
    await onRefresh?.()
  }

  return (
    <Grid container spacing={6}>
      {error ? (
        <Grid size={{ xs: 12 }}>
          <Alert severity='error'>{error}</Alert>
        </Grid>
      ) : null}

      <Grid size={{ xs: 12 }}>
        <ParticipantListCards data={participants} />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <ParticipantListTable
          tableData={participants}
          loading={loading}
          onRefresh={handleRefresh}
        />
      </Grid>
    </Grid>
  )
}

export default ParticipantList
