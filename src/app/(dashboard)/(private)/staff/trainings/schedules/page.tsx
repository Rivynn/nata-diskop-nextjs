import Card from '@mui/material/Card'

import ScheduleWrapper from '@views/admin/trainings/schedules/ScheduleWrapper'
import AppFullCalendar from '@/libs/styles/AppFullCalendar'

const StaffSchedulesPage = () => {
  return (
    <Card className='overflow-visible'>
      <AppFullCalendar className='app-calendar'>
        <ScheduleWrapper />
      </AppFullCalendar>
    </Card>
  )
}

export default StaffSchedulesPage
