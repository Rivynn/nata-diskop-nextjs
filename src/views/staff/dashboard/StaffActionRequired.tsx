'use client'

import Link from 'next/link'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import type { StaffActionItem } from '@/services/staff/staff-dashboard.service'

type Props = {
  items: StaffActionItem[]
}

const StaffActionRequired = ({ items }: Props) => {
  return (
    <Card className='bs-full'>
      <CardHeader title='Perlu Tindakan' subheader='Prioritas tugas operasional pegawai' />

      <CardContent className='flex flex-col gap-5'>
        {items.map(item => (
          <Link key={item.key} href={item.href} className='flex items-center gap-4 hover:opacity-80 transition-opacity'>
            <CustomAvatar variant='rounded' skin='light' color={item.color} size={42}>
              <i className={`${item.icon} text-xl`} />
            </CustomAvatar>

            <div className='flex-1 min-is-0'>
              <Typography className='font-medium' color='text.primary'>
                {item.title}
              </Typography>
              <Typography variant='body2' color='text.secondary' noWrap>
                {item.description}
              </Typography>
            </div>

            <Chip label={item.count} size='small' variant='tonal' color={item.count > 0 ? item.color : 'secondary'} />
          </Link>
        ))}
      </CardContent>
    </Card>
  )
}

export default StaffActionRequired
