'use client'

import { useState } from 'react'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import OptionMenu from '@core/components/option-menu'
import { useAdminDashboard } from '@/hooks/useAdminDashboard'
import type {
  InstructorSortType,
  PopularInstructorItem
} from '@/services/admin-dashboard.service'

const PopularInstructors = () => {
  const [sortBy, setSortBy] = useState<InstructorSortType>('trainings')
  const { data: dashboard } = useAdminDashboard({ sortBy })

  const instructors = dashboard?.popularInstructors ?? []

  const menuOptions = [
    'Pelatihan Terbanyak',
    'Peserta Terbanyak',
    'Rating Tertinggi',
    'Kelulusan Tertinggi'
  ]

  const handleMenuSelect = (option: string) => {
    switch (option) {
      case 'Peserta Terbanyak':
        setSortBy('participants')
        break
      case 'Rating Tertinggi':
        setSortBy('rating')
        break
      case 'Kelulusan Tertinggi':
        setSortBy('completion')
        break
      case 'Pelatihan Terbanyak':
      default:
        setSortBy('trainings')
        break
    }
  }

  const getMetricValue = (item: PopularInstructorItem) => {
    switch (sortBy) {
      case 'participants':
        return item.totalParticipants
      case 'rating':
        return item.rating.toFixed(1)
      case 'completion':
        return `${item.completionRate}%`
      case 'trainings':
      default:
        return item.totalTrainings
    }
  }

  const getMetricLabel = () => {
    switch (sortBy) {
      case 'participants':
        return 'peserta'
      case 'rating':
        return 'rating'
      case 'completion':
        return 'lulus'
      case 'trainings':
      default:
        return 'pelatihan'
    }
  }

  return (
    <Card className='bs-full'>
      <CardHeader
        title='Pelatih Populer'
        action={
          <OptionMenu options={menuOptions} onOptionClick={handleMenuSelect} />
        }
      />

      <Divider />

      <div className='flex justify-between plb-4 pli-6'>
        <Typography className='uppercase'>pelatih</Typography>
        <Typography className='uppercase'>{getMetricLabel()}</Typography>
      </div>

      <Divider />

      <CardContent className='flex flex-col gap-4'>
        {instructors.map((item, i) => (
          <div key={item.id ?? i} className='flex items-center gap-4'>
            <CustomAvatar size={34} src={item.avatar} />

            <div className='flex justify-between items-center is-full gap-4'>
              <div>
                <Typography className='font-medium' color='text.primary'>
                  {item.name}
                </Typography>
                <Typography variant='body2'>{item.specialization}</Typography>
              </div>

              <Typography className='font-medium' color='text.primary'>
                {getMetricValue(item)}
              </Typography>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

export default PopularInstructors
