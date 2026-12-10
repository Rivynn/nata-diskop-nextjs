'use client'

// React Imports
import { useEffect, useRef } from 'react'

// MUI Imports
import { useTheme } from '@mui/material/styles'

// Third-party imports
import type { Dispatch } from '@reduxjs/toolkit'
import 'bootstrap-icons/font/bootstrap-icons.css'

import FullCalendar from '@fullcalendar/react'
import listPlugin from '@fullcalendar/list'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import type { CalendarOptions } from '@fullcalendar/core'

// Type Imports
import type {
  AddEventType,
  CalendarColors,
  CalendarType
} from '@/types/apps/calendarTypes'

// Slice Imports
import {
  filterEvents,
  selectedEvent,
  updateEvent
} from '@/redux-store/slices/calendar'

type CalendarProps = {
  calendarStore: CalendarType
  calendarApi: any
  setCalendarApi: (val: any) => void
  calendarsColor: CalendarColors
  dispatch: Dispatch
  handleLeftSidebarToggle: () => void
  handleAddEventSidebarToggle: () => void
  onPersistEventDrop?: (eventPayload: {
    id: string | number
    title: string
    start: Date | string
    end: Date | string | null
    allDay: boolean
    extendedProps?: Record<string, any>
  }) => Promise<unknown>
}

// Blank Event
const blankEvent: AddEventType = {
  title: '',
  start: '',
  end: '',
  allDay: false,
  url: '',
  extendedProps: {
    calendar: 'Pelatihan',
    instructor: '',
    location: '',
    room: '',
    capacity: 30,
    guests: [],
    description: ''
  }
}

const Calendar = (props: CalendarProps) => {
  // Props
  const {
    calendarStore,
    calendarApi,
    setCalendarApi,
    calendarsColor,
    dispatch,
    handleAddEventSidebarToggle,
    handleLeftSidebarToggle,
    onPersistEventDrop
  } = props

  // Refs
  const calendarRef = useRef<any>(null)

  // Hooks
  const theme = useTheme()

  useEffect(() => {
    if (calendarApi === null) {
      setCalendarApi(calendarRef.current?.getApi())
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const syncCalendarChangeToBackend = async (fcEvent: any) => {
    const serialized = {
      id: fcEvent.id,
      title: fcEvent.title,
      start: fcEvent.start ?? new Date(),
      end: fcEvent.end ?? fcEvent.start ?? new Date(),
      allDay: Boolean(fcEvent.allDay),
      extendedProps: {
        ...(fcEvent.extendedProps || {}),
        calendar: fcEvent.extendedProps?.calendar || 'Pelatihan'
      }
    }

    dispatch(updateEvent(serialized))
    dispatch(filterEvents())

    if (onPersistEventDrop) {
      try {
        await onPersistEventDrop(serialized)
      } catch {
        // Error ditangani di hook
      }
    }
  }

  // Calendar Options
  const calendarOptions: CalendarOptions = {
    events: calendarStore.events,

    plugins: [
      interactionPlugin,
      dayGridPlugin,
      timeGridPlugin,
      listPlugin
    ],

    initialView: 'dayGridMonth',

    headerToolbar: {
      start: 'sidebarToggle, prev, next, title',
      end: 'dayGridMonth,timeGridWeek,timeGridDay,listMonth'
    },

    views: {
      week: {
        titleFormat: {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        }
      }
    },

    editable: true,
    eventResizableFromStart: true,
    dragScroll: true,
    dayMaxEvents: 2,
    navLinks: true,

    eventClassNames({ event: calendarEvent }: any) {
      const calendarType =
        calendarEvent.extendedProps?.calendar as keyof CalendarColors

      const colorName = calendarsColor[calendarType]

      return [`event-bg-${colorName || 'primary'}`]
    },

    eventClick({ event: clickedEvent, jsEvent }: any) {
      jsEvent.preventDefault()

      dispatch(selectedEvent(clickedEvent))
      handleAddEventSidebarToggle()

      if (clickedEvent.url) {
        window.open(clickedEvent.url, '_blank')
      }
    },

    customButtons: {
      sidebarToggle: {
        icon: 'tabler tabler-menu-2',
        click() {
          handleLeftSidebarToggle()
        }
      }
    },

    dateClick(info: any) {
      const ev = {
        ...blankEvent,
        start: info.date,
        end: info.date,
        allDay: true,
        extendedProps: {
          ...blankEvent.extendedProps,
          calendar: 'Pelatihan'
        }
      }

      dispatch(selectedEvent(ev))
      handleAddEventSidebarToggle()
    },

    async eventDrop({ event: droppedEvent }: any) {
      await syncCalendarChangeToBackend(droppedEvent)
    },

    async eventResize({ event: resizedEvent }: any) {
      await syncCalendarChangeToBackend(resizedEvent)
    },

    ref: calendarRef,
    direction: theme.direction
  }

  return <FullCalendar {...calendarOptions} />
}

export default Calendar
