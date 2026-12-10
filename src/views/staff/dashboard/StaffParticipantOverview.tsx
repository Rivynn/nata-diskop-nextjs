'use client'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'

import type { StaffDashboardPayload } from '@/services/staff/staff-dashboard.service'

type Props = {
  dashboard: StaffDashboardPayload | null
}

const StaffParticipantOverview = ({ dashboard }: Props) => {
  const items = dashboard?.overview.participantStatus ?? []

  return (
    <Card className='h-full'>
      <CardHeader
        title='Status Peserta Aktif'
        subheader='Distribusi progres peserta dalam program pelatihan'
      />

      <CardContent className='flex flex-col gap-8'>
        {items.map((item, i) => (
          <div key={i} className='flex items-center gap-4'>
            <div className='relative flex items-center justify-center'>
              <CircularProgress
                variant='determinate'
                size={54}
                value={100}
                thickness={3}
                className='absolute text-[var(--mui-palette-customColors-trackBg)]'
              />

              <CircularProgress
                variant='determinate'
                size={54}
                value={item.progress}
                thickness={3}
                color={item.color}
                sx={{
                  '& .MuiCircularProgress-circle': {
                    strokeLinecap: 'round'
                  }
                }}
              />

              <Typography className='absolute font-medium' color='text.primary'>
                {`${item.progress}%`}
              </Typography>
            </div>

            <div className='flex justify-between items-center is-full gap-4'>
              <div>
                <Typography className='font-medium mbe-1.5' color='text.primary'>
                  {item.title}
                </Typography>
                <Typography variant='body2'>
                  {`${item.participants.toLocaleString('id-ID')} Peserta`}
                </Typography>
              </div>

              <Chip label='Aktif' size='small' variant='tonal' color='success' />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

export default StaffParticipantOverview
