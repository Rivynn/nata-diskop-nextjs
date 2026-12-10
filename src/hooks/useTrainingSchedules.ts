'use client'

import { useCallback, useEffect, useState } from 'react'

import { useDispatch, useSelector } from 'react-redux'

import type {
  AddEventType,
  CalendarFiltersType,
  CalendarType
} from '@/types/apps/calendarTypes'
import {
  addEvent,
  deleteEvent,
  filterEvents,
  selectedEvent,
  updateEvent
} from '@/redux-store/slices/calendar'
import type { ScheduleOptionsData } from '@/services/schedule.service'

const ALL_CALENDARS: CalendarFiltersType[] = [
  'Pelatihan',
  'Pendaftaran',
  'Penilaian',
  'Sertifikasi',
  'Dibatalkan'
]

export function useTrainingSchedules() {
  const dispatch = useDispatch()
  const calendarStore = useSelector(
    (state: { calendarReducer: CalendarType }) => state.calendarReducer
  )

  const [loading, setLoading] = useState<boolean>(true)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [options, setOptions] = useState<ScheduleOptionsData>({
    trainings: [],
    instructors: []
  })

  const fetchSchedules = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/trainings/schedules', {
        cache: 'no-store'
      })
      const json = await res.json()

      if (!res.ok) {
        throw new Error(json?.message || 'Gagal memuat data jadwal.')
      }

      const dbEvents: any[] = Array.isArray(json.events)
        ? json.events
        : Array.isArray(json.data)
          ? json.data
          : []

      // Bersihkan event lama di store lalu masukkan event dari DB
      const existingIds = (calendarStore.events || []).map((e: any) => e.id)
      for (const oldId of existingIds) {
        if (oldId !== undefined && oldId !== null) {
          dispatch(deleteEvent(oldId))
        }
      }

      for (const ev of dbEvents) {
        dispatch(
          addEvent({
            ...ev,
            start: new Date(ev.start),
            end: ev.end ? new Date(ev.end) : new Date(ev.start)
          })
        )
      }

      // Pastikan semua kategori filter aktif saat load awal
      const currentSelected = calendarStore.selectedCalendars || []
      for (const label of ALL_CALENDARS) {
        if (!currentSelected.includes(label)) {
          // filterCalendarLabel toggles; sinkronisasi lewat filterEvents()
        }
      }

      dispatch(filterEvents())

      if (json.options) {
        setOptions(json.options)
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat jadwal.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [dispatch])

  useEffect(() => {
    fetchSchedules()
  }, [fetchSchedules])

  const createSchedule = useCallback(
    async (payload: AddEventType & { trainingId?: string }) => {
      setSubmitting(true)
      setError(null)

      try {
        const res = await fetch('/api/trainings/schedules', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            trainingId: payload.trainingId,
            title: payload.title,
            start:
              payload.start instanceof Date
                ? payload.start.toISOString()
                : payload.start,
            end:
              payload.end instanceof Date
                ? payload.end.toISOString()
                : payload.end,
            allDay: payload.allDay,
            calendar: payload.extendedProps?.calendar || 'Pelatihan',
            instructor: payload.extendedProps?.instructor || '',
            location: payload.extendedProps?.location || '',
            room: payload.extendedProps?.room || '',
            capacity: payload.extendedProps?.capacity || 30,
            description: payload.extendedProps?.description || ''
          })
        })

        const json = await res.json()
        if (!res.ok) {
          throw new Error(json?.message || 'Gagal menyimpan jadwal baru.')
        }

        const created = {
          ...json.data,
          start: new Date(json.data.start),
          end: json.data.end ? new Date(json.data.end) : new Date(json.data.start)
        }

        dispatch(addEvent(created))
        dispatch(filterEvents())

        return created
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Gagal menyimpan jadwal baru.'
        setError(message)
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    [dispatch]
  )

  const updateSchedule = useCallback(
    async (
      id: string | number,
      payload: Partial<AddEventType> & { trainingId?: string }
    ) => {
      setSubmitting(true)
      setError(null)

      try {
        const res = await fetch(`/api/trainings/schedules/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            trainingId: payload.trainingId,
            title: payload.title,
            start:
              payload.start instanceof Date
                ? payload.start.toISOString()
                : payload.start,
            end:
              payload.end instanceof Date
                ? payload.end.toISOString()
                : payload.end,
            allDay: payload.allDay,
            calendar: payload.extendedProps?.calendar,
            instructor: payload.extendedProps?.instructor,
            location: payload.extendedProps?.location,
            room: payload.extendedProps?.room,
            capacity: payload.extendedProps?.capacity,
            description: payload.extendedProps?.description
          })
        })

        const json = await res.json()
        if (!res.ok) {
          throw new Error(json?.message || 'Gagal memperbarui jadwal.')
        }

        const updated = {
          ...json.data,
          start: new Date(json.data.start),
          end: json.data.end ? new Date(json.data.end) : new Date(json.data.start)
        }

        dispatch(updateEvent(updated))
        dispatch(filterEvents())

        return updated
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Gagal memperbarui jadwal.'
        setError(message)
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    [dispatch]
  )

  const deleteSchedule = useCallback(
    async (id: string | number) => {
      setSubmitting(true)
      setError(null)

      try {
        const res = await fetch(`/api/trainings/schedules/${id}`, {
          method: 'DELETE'
        })

        const json = await res.json()
        if (!res.ok) {
          throw new Error(json?.message || 'Gagal menghapus jadwal.')
        }

        dispatch(deleteEvent(id))
        dispatch(selectedEvent(null))
        dispatch(filterEvents())
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Gagal menghapus jadwal.'
        setError(message)
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    [dispatch]
  )

  return {
    events: calendarStore.filteredEvents?.length
      ? calendarStore.filteredEvents
      : calendarStore.events,
    calendarStore,
    options,
    loading,
    submitting,
    error,
    refetch: fetchSchedules,
    createSchedule,
    updateSchedule,
    deleteSchedule
  }
}
