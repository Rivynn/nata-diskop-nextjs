'use client'

import { useState } from 'react'

import { useMediaQuery } from '@mui/material'
import type { Theme } from '@mui/material/styles'
import { useDispatch } from 'react-redux'

import type { CalendarColors } from '@/types/apps/calendarTypes'
import { useTrainingSchedules } from '@/hooks/useTrainingSchedules'

import Calendar from './Calendar'
import SidebarLeft from './SidebarLeft'
import AddEventSidebar from './AddEventSidebar'

const calendarsColor: CalendarColors = {
  Pelatihan: 'primary',
  Pendaftaran: 'info',
  Penilaian: 'warning',
  Sertifikasi: 'success',
  Dibatalkan: 'error'
}

const ScheduleWrapper = () => {
  const [calendarApi, setCalendarApi] = useState<null | any>(null)
  const [leftSidebarOpen, setLeftSidebarOpen] = useState<boolean>(false)
  const [addEventSidebarOpen, setAddEventSidebarOpen] = useState<boolean>(false)

  const dispatch = useDispatch()
  const mdAbove = useMediaQuery((theme: Theme) => theme.breakpoints.up('md'))

  const {
    calendarStore,
    options,
    loading,
    submitting,
    createSchedule,
    updateSchedule,
    deleteSchedule
  } = useTrainingSchedules()

  return (
    <>
      <SidebarLeft
        mdAbove={mdAbove}
        dispatch={dispatch}
        calendarApi={calendarApi}
        calendarStore={calendarStore}
        calendarsColor={calendarsColor}
        leftSidebarOpen={leftSidebarOpen}
        handleLeftSidebarToggle={() => setLeftSidebarOpen(prev => !prev)}
        handleAddEventSidebarToggle={() => setAddEventSidebarOpen(prev => !prev)}
      />

      <div className='p-6 pbe-0 flex-grow overflow-visible bg-backgroundPaper rounded'>
        <Calendar
          dispatch={dispatch}
          calendarApi={calendarApi}
          calendarStore={calendarStore}
          setCalendarApi={setCalendarApi}
          calendarsColor={calendarsColor}
          handleLeftSidebarToggle={() => setLeftSidebarOpen(prev => !prev)}
          handleAddEventSidebarToggle={() => setAddEventSidebarOpen(prev => !prev)}
          onPersistEventDrop={async ev => {
            await updateSchedule(ev.id, {
              title: ev.title,
              start: ev.start,
              end: ev.end,
              allDay: ev.allDay,
              extendedProps: ev.extendedProps
            })
          }}
        />
      </div>

      <AddEventSidebar
        dispatch={dispatch}
        calendarApi={calendarApi}
        calendarStore={calendarStore}
        addEventSidebarOpen={addEventSidebarOpen}
        handleAddEventSidebarToggle={() => setAddEventSidebarOpen(prev => !prev)}
        trainingOptions={options.trainings}
        instructorOptions={options.instructors}
        submitting={loading || submitting}
        onSaveSchedule={async (payload, existingId) => {
          if (existingId) {
            await updateSchedule(existingId, payload)
          } else {
            await createSchedule(payload)
          }
        }}
        onDeleteSchedule={async id => {
          await deleteSchedule(id)
        }}
      />
    </>
  )
}

export default ScheduleWrapper
